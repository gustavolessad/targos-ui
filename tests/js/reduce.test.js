/*
 * A redução da imagem no navegador (resources/js/reduce.js): a medida
 * nova, o tipo de saída pelo `accept`, o nome novo e quando não mexer.
 * O desenho no canvas é trocado por um falso (`io`). Roda com `npm test`.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import {
    QUALIDADE,
    aceitaWebp,
    desenharReduzida,
    ehImagemReduzivel,
    megabytes,
    medidaReduzida,
    nomeComTipo,
    reduzirArquivos,
    reduzirImagem,
    tipoDeSaida,
} from '../../resources/js/reduce.js';

const MB = 1024 * 1024;

function arquivo(nome, tamanho, tipo, lastModified = 123) {
    return new File([new Uint8Array(tamanho)], nome, { type: tipo, lastModified });
}

/**
 * O navegador de mentira: `ler` devolve a medida pedida, `codificar`
 * devolve a saída pedida e anota com o que foi chamado.
 */
function ioFalso({ largura = 4000, altura = 3000, saida = null, webp = true, falharAoLer = false, falharAoCodificar = false } = {}) {
    const io = {
        codificadoCom: null,
        fechadas: 0,
        lidas: 0,
        async ler() {
            io.lidas += 1;

            if (falharAoLer) {
                throw new Error('formato desconhecido');
            }

            return { largura, altura, fonte: 'fonte', fechar: () => { io.fechadas += 1; } };
        },
        async codificar(fonte, novaLargura, novaAltura, tipo, qualidade) {
            io.codificadoCom = { largura: novaLargura, altura: novaAltura, tipo, qualidade };

            if (falharAoCodificar) {
                throw new Error('sem memória');
            }

            return saida ?? new Blob([new Uint8Array(100 * 1024)], { type: tipo });
        },
        async codificaWebp() {
            return webp;
        },
    };

    return io;
}

test('medidaReduzida: o lado maior vira o limite, a proporção fica', () => {
    assert.deepEqual(medidaReduzida(4000, 3000, 1200), { largura: 1200, altura: 900 });
    assert.deepEqual(medidaReduzida(1000, 4000, 1200), { largura: 300, altura: 1200 });
    assert.deepEqual(medidaReduzida(800, 600, 1200), { largura: 800, altura: 600 });
    assert.deepEqual(medidaReduzida(10000, 1, 1200), { largura: 1200, altura: 1 });
});

test('ehImagemReduzivel: só JPEG, PNG e WebP', () => {
    assert.equal(ehImagemReduzivel('image/jpeg'), true);
    assert.equal(ehImagemReduzivel('image/png'), true);
    assert.equal(ehImagemReduzivel('image/webp'), true);
    assert.equal(ehImagemReduzivel('image/gif'), false);
    assert.equal(ehImagemReduzivel('application/pdf'), false);
    assert.equal(ehImagemReduzivel(''), false);
});

test('aceitaWebp: pelo accept do campo', () => {
    assert.equal(aceitaWebp('image/jpeg,image/png,image/webp'), true);
    assert.equal(aceitaWebp('.jpg,.webp'), true);
    assert.equal(aceitaWebp('image/*'), true);
    assert.equal(aceitaWebp(null), true);
    assert.equal(aceitaWebp(''), true);
    assert.equal(aceitaWebp('image/jpeg,image/png'), false);
});

test('tipoDeSaida: WebP quando o campo e o navegador aceitam; senão o tipo do original', () => {
    assert.equal(tipoDeSaida('image/png', 'image/jpeg,image/png,image/webp', true), 'image/webp');
    assert.equal(tipoDeSaida('image/png', 'image/jpeg,image/png', true), 'image/png');
    assert.equal(tipoDeSaida('image/jpeg', null, false), 'image/jpeg');
    assert.equal(tipoDeSaida('image/png', null, false), 'image/png');
});

test('nomeComTipo troca a extensão', () => {
    assert.equal(nomeComTipo('foto.JPG', 'image/webp'), 'foto.webp');
    assert.equal(nomeComTipo('logo.png', 'image/png'), 'logo.png');
    assert.equal(nomeComTipo('minha.foto.jpeg', 'image/jpeg'), 'minha.foto.jpg');
    assert.equal(nomeComTipo('sem-extensao', 'image/jpeg'), 'sem-extensao.jpg');
});

test('megabytes: o limite do campo em MB', () => {
    assert.equal(megabytes('10'), 10);
    assert.equal(megabytes(2.5), 2.5);
    assert.equal(megabytes(null), null);
    assert.equal(megabytes(''), null);
    assert.equal(megabytes('0'), null);
    assert.equal(megabytes('abc'), null);
});

test('reduzirImagem: a grande sai menor, em WebP, com o lastModified do original', async () => {
    const original = arquivo('foto.jpg', 5 * MB, 'image/jpeg', 123);
    const io = ioFalso({ saida: new Blob([new Uint8Array(400 * 1024)], { type: 'image/webp' }) });

    const reduzido = await reduzirImagem(original, { lado: 1200, accept: 'image/jpeg,image/webp' }, io);

    assert.equal(reduzido.name, 'foto.webp');
    assert.equal(reduzido.type, 'image/webp');
    assert.equal(reduzido.size, 400 * 1024);
    assert.equal(reduzido.lastModified, 123);
    assert.deepEqual(io.codificadoCom, { largura: 1200, altura: 900, tipo: 'image/webp', qualidade: QUALIDADE });
    assert.equal(QUALIDADE, 0.85);
});

test('reduzirImagem: sem WebP no navegador, sai no tipo do original', async () => {
    const io = ioFalso({ webp: false });

    const reduzido = await reduzirImagem(arquivo('foto.png', 5 * MB, 'image/png'), { lado: 1200 }, io);

    assert.equal(reduzido.type, 'image/png');
    assert.equal(reduzido.name, 'foto.png');
});

test('reduzirImagem: pequena e dentro do max, fica o original sem recodificar', async () => {
    const original = arquivo('foto.jpg', 2 * MB, 'image/jpeg');
    const io = ioFalso({ largura: 800, altura: 600 });

    const reduzido = await reduzirImagem(original, { lado: 1200, max: 10 }, io);

    assert.equal(reduzido, original);
    assert.equal(io.codificadoCom, null);
    assert.equal(io.fechadas, 1);
});

test('reduzirImagem: pequena mas acima do max, recodifica na mesma medida', async () => {
    const io = ioFalso({ largura: 800, altura: 600 });

    await reduzirImagem(arquivo('foto.jpg', 12 * MB, 'image/jpeg'), { lado: 1200, max: '10' }, io);

    assert.deepEqual(io.codificadoCom, { largura: 800, altura: 600, tipo: 'image/webp', qualidade: QUALIDADE });
});

test('reduzirImagem: resultado maior que o original, fica o original', async () => {
    const original = arquivo('foto.jpg', 300 * 1024, 'image/jpeg');
    const io = ioFalso({ saida: new Blob([new Uint8Array(500 * 1024)], { type: 'image/webp' }) });

    assert.equal(await reduzirImagem(original, { lado: 1200 }, io), original);
});

test('reduzirImagem: ler falha (formato que o navegador não lê), fica o original', async () => {
    const original = arquivo('foto.jpg', 5 * MB, 'image/jpeg');

    assert.equal(await reduzirImagem(original, { lado: 1200 }, ioFalso({ falharAoLer: true })), original);
});

test('reduzirImagem: codificar falha ou não devolve nada, fica o original, e a fonte é fechada', async () => {
    const original = arquivo('foto.jpg', 5 * MB, 'image/jpeg');
    const falhou = ioFalso({ falharAoCodificar: true });

    assert.equal(await reduzirImagem(original, { lado: 1200 }, falhou), original);
    assert.equal(falhou.fechadas, 1);

    const vazio = ioFalso();
    vazio.codificar = async () => null;

    assert.equal(await reduzirImagem(original, { lado: 1200 }, vazio), original);
    assert.equal(vazio.fechadas, 1);
});

test('reduzirImagem: o que não é JPEG, PNG ou WebP passa sem tocar', async () => {
    const pdf = arquivo('nota.pdf', 5 * MB, 'application/pdf');
    const gif = arquivo('anima.gif', 5 * MB, 'image/gif');
    const io = ioFalso();

    assert.equal(await reduzirImagem(pdf, { lado: 1200 }, io), pdf);
    assert.equal(await reduzirImagem(gif, { lado: 1200 }, io), gif);
    assert.equal(io.lidas, 0);
});

test('reduzirImagem: sem lado, não mexe', async () => {
    const original = arquivo('foto.jpg', 5 * MB, 'image/jpeg');
    const io = ioFalso();

    assert.equal(await reduzirImagem(original, { lado: null }, io), original);
    assert.equal(io.lidas, 0);
});

test('reduzirArquivos: um por vez, na ordem', async () => {
    const io = ioFalso();
    const ordem = [];
    const ler = io.ler;
    io.ler = async (lido) => { ordem.push(lido.name); return ler(lido); };

    const lista = await reduzirArquivos(
        [arquivo('a.jpg', 5 * MB, 'image/jpeg'), arquivo('b.pdf', MB, 'application/pdf'), arquivo('c.png', 5 * MB, 'image/png')],
        { lado: 1200 },
        io,
    );

    assert.deepEqual(ordem, ['a.jpg', 'c.png']);
    assert.deepEqual(lista.map((item) => item.name), ['a.webp', 'b.pdf', 'c.webp']);
});

test('desenharReduzida: desenha na medida com a suavização alta (a baixa serrilha a textura da foto)', () => {
    const chamadas = [];
    const contexto = {
        imageSmoothingEnabled: false,
        imageSmoothingQuality: 'low',
        drawImage: (...argumentos) => chamadas.push({ argumentos, qualidade: contexto.imageSmoothingQuality, ligada: contexto.imageSmoothingEnabled }),
    };

    desenharReduzida(contexto, 'fonte', 1200, 900);

    assert.deepEqual(chamadas, [{ argumentos: ['fonte', 0, 0, 1200, 900], qualidade: 'high', ligada: true }]);
});
