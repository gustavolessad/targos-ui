/*
 * A redução da imagem no navegador, antes de enviar: a foto de 12 MB do
 * celular vira uma de ~1 MB, sobe rápido e não esbarra no limite do
 * servidor. É o `reduce` do <x-ui.file> e do <x-ui.image> (file.js,
 * image.js): o lado maior, em pixels.
 *
 * Só JPEG, PNG e WebP. A imagem sai em WebP quando o campo aceita WebP e
 * o navegador o codifica (a transparência do PNG vai junto); senão, no
 * tipo do original — o PNG nunca vira JPEG, que não tem transparência.
 *
 * **Fica o original** quando não há o que ganhar ou quando algo falha:
 * a imagem já é pequena e cabe no `max` (recomprimir só a pioraria), o
 * resultado não ficou menor, o navegador não lê o formato ou falta
 * memória. Aí o caminho de sempre segue, e o `max` decide.
 *
 * O `File` novo guarda o `lastModified` do original: quem identifica o
 * arquivo pelo nome, tamanho e data continua achando o mesmo.
 *
 * A leitura e o desenho ficam atrás do `io` (o padrão é o do navegador),
 * para os testes rodarem sem canvas.
 */

/** A qualidade do WebP e do JPEG: boa para foto, e uma fração do tamanho. */
export const QUALIDADE = 0.85;

const REDUZIVEIS = ['image/jpeg', 'image/png', 'image/webp'];

const EXTENSOES = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** O limite do campo em MB: `'10'` → 10; ausente, zero ou inválido → null (sem limite). */
export function megabytes(max) {
    if (max === null || max === undefined || String(max).trim() === '') {
        return null;
    }

    const numero = Number(max);

    return Number.isFinite(numero) && numero > 0 ? numero : null;
}

/** Se a redução sabe ler e regravar o tipo: JPEG, PNG e WebP. */
export function ehImagemReduzivel(tipo) {
    return REDUZIVEIS.includes(String(tipo ?? '').toLowerCase());
}

/**
 * A medida nova: o lado maior vira `lado`, e o outro acompanha na mesma
 * proporção (arredondado, nunca abaixo de 1). Já cabendo, fica igual.
 */
export function medidaReduzida(largura, altura, lado) {
    const maior = Math.max(largura, altura);

    if (maior <= lado) {
        return { largura, altura };
    }

    const fator = lado / maior;

    return {
        largura: Math.max(1, Math.round(largura * fator)),
        altura: Math.max(1, Math.round(altura * fator)),
    };
}

/** Se o `accept` do campo deixa entrar WebP; sem `accept`, tudo entra. */
export function aceitaWebp(accept) {
    const regras = String(accept ?? '').split(',').map((regra) => regra.trim().toLowerCase()).filter(Boolean);

    if (regras.length === 0) {
        return true;
    }

    return regras.some((regra) => ['image/webp', '.webp', 'image/*', '*', '*/*'].includes(regra));
}

/** O tipo em que a imagem reduzida é gravada. */
export function tipoDeSaida(tipoOriginal, accept, codificaWebp) {
    if (codificaWebp && aceitaWebp(accept)) {
        return 'image/webp';
    }

    return String(tipoOriginal).toLowerCase();
}

/** O nome com a extensão do tipo: `foto.JPG` em WebP → `foto.webp`. */
export function nomeComTipo(nome, tipo) {
    const extensao = EXTENSOES[tipo];
    const texto = String(nome ?? '');

    if (! extensao) {
        return texto;
    }

    const ponto = texto.lastIndexOf('.');
    const base = ponto > 0 ? texto.slice(0, ponto) : texto;

    return `${base}.${extensao}`;
}

/**
 * Desenha a imagem na medida nova. A suavização vai na alta: a padrão
 * (`low`) reduz de 4000 para 1200 px sem média dos vizinhos, e a textura
 * da foto (tecido, madeira, moldura) sai serrilhada.
 */
export function desenharReduzida(contexto, fonte, largura, altura) {
    contexto.imageSmoothingEnabled = true;
    contexto.imageSmoothingQuality = 'high';
    contexto.drawImage(fonte, 0, 0, largura, altura);
}

let webpDoNavegador = null;

/** O navegador de verdade: `createImageBitmap` e um canvas. */
const IO_DO_NAVEGADOR = {
    async ler(arquivo) {
        // `from-image`: a foto do celular gira pelo EXIF, e não sai deitada.
        const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' });

        return { largura: bitmap.width, altura: bitmap.height, fonte: bitmap, fechar: () => bitmap.close() };
    },

    async codificar(fonte, largura, altura, tipo, qualidade) {
        if (typeof OffscreenCanvas === 'function') {
            const tela = new OffscreenCanvas(largura, altura);
            desenharReduzida(tela.getContext('2d'), fonte, largura, altura);

            return tela.convertToBlob({ type: tipo, quality: qualidade });
        }

        const tela = document.createElement('canvas');
        tela.width = largura;
        tela.height = altura;
        desenharReduzida(tela.getContext('2d'), fonte, largura, altura);

        return new Promise((resolver) => tela.toBlob(resolver, tipo, qualidade));
    },

    /** Se o navegador grava WebP: pede um de 1×1 e vê o que volta (o que não sabe devolve PNG). Uma vez só. */
    async codificaWebp() {
        if (webpDoNavegador === null) {
            webpDoNavegador = IO_DO_NAVEGADOR.codificar(
                typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1) : document.createElement('canvas'),
                1,
                1,
                'image/webp',
                QUALIDADE,
            ).then((blob) => blob?.type === 'image/webp', () => false);
        }

        return webpDoNavegador;
    },
};

/**
 * A imagem reduzida, ou o próprio `arquivo` quando não há o que ganhar
 * ou algo falha.
 *
 * `lado` é o lado maior, em pixels (sem ele, nada muda); `accept` é o
 * do campo (decide se pode sair WebP); `max`, o limite do campo em MB
 * (a imagem pequena que passa dele é recomprimida na mesma medida).
 */
export async function reduzirImagem(arquivo, { lado, accept = null, max = null } = {}, io = IO_DO_NAVEGADOR) {
    const limite = Number(lado);

    if (! Number.isFinite(limite) || limite <= 0 || ! ehImagemReduzivel(arquivo?.type)) {
        return arquivo;
    }

    let lida;

    try {
        lida = await io.ler(arquivo);
    } catch {
        return arquivo;
    }

    try {
        const maximo = megabytes(max);
        const cabeNoMax = maximo === null || arquivo.size <= maximo * 1024 * 1024;

        if (Math.max(lida.largura, lida.altura) <= limite && cabeNoMax) {
            return arquivo;
        }

        const medida = medidaReduzida(lida.largura, lida.altura, limite);
        const tipo = tipoDeSaida(arquivo.type, accept, await io.codificaWebp());
        const blob = await io.codificar(lida.fonte, medida.largura, medida.altura, tipo, QUALIDADE);

        if (! blob || blob.size >= arquivo.size) {
            return arquivo;
        }

        // O tipo é o que voltou: o navegador que não grava o pedido devolve outro (PNG).
        const tipoGravado = blob.type || tipo;

        return new File([blob], nomeComTipo(arquivo.name, tipoGravado), {
            type: tipoGravado,
            lastModified: arquivo.lastModified,
        });
    } catch {
        return arquivo;
    } finally {
        try {
            lida.fechar?.();
        } catch {
            // Fechar é só soltar memória: a falha aqui não muda o resultado.
        }
    }
}

/** A lista reduzida, um arquivo por vez, na ordem (a memória de um celular não aguenta doze fotos abertas juntas). */
export async function reduzirArquivos(lista, opcoes, io = IO_DO_NAVEGADOR) {
    const reduzidos = [];

    for (const arquivo of Array.from(lista ?? [])) {
        reduzidos.push(await reduzirImagem(arquivo, opcoes, io));
    }

    return reduzidos;
}
