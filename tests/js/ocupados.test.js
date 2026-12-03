/*
 * O Salvar que espera (resources/js/ocupados.js): o formulário com um
 * campo ainda preparando os arquivos (a redução da foto) segura o envio
 * e o refaz quando termina. Formulário e evento de mentira, sem DOM.
 * Roda com `npm test`.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { arquivosProntos, marcarOcupado, segurarEnvio } from '../../resources/js/ocupados.js';

function formularioFalso() {
    const formulario = {
        reenvios: [],
        requestSubmit(botao) {
            formulario.reenvios.push(botao);
        },
    };

    return formulario;
}

function eventoFalso(formulario, submitter = null) {
    const evento = {
        target: formulario,
        submitter,
        prevenido: false,
        parado: false,
        preventDefault() {
            evento.prevenido = true;
        },
        stopImmediatePropagation() {
            evento.parado = true;
        },
    };

    return evento;
}

/** Uma promessa e quem a resolve ou rejeita, para o teste decidir quando o trabalho acaba. */
function trabalho() {
    let resolver;
    let rejeitar;
    const promessa = new Promise((ok, falha) => {
        resolver = ok;
        rejeitar = falha;
    });

    return { promessa, resolver, rejeitar };
}

/** Deixa as promessas pendentes andarem. */
const andar = () => new Promise((resolver) => setTimeout(resolver, 0));

test('sem trabalho, o envio passa sem ser tocado', () => {
    const formulario = formularioFalso();
    const evento = eventoFalso(formulario);

    segurarEnvio(evento);

    assert.equal(evento.prevenido, false);
    assert.equal(evento.parado, false);
    assert.deepEqual(formulario.reenvios, []);
});

test('com trabalho, segura e reenvia uma vez quando termina, com o mesmo botão', async () => {
    const formulario = formularioFalso();
    const botao = { form: formulario };
    const reduzindo = trabalho();

    marcarOcupado(formulario, reduzindo.promessa);

    const evento = eventoFalso(formulario, botao);
    segurarEnvio(evento);

    assert.equal(evento.prevenido, true);
    assert.equal(evento.parado, true);
    assert.deepEqual(formulario.reenvios, []);

    reduzindo.resolver();
    await arquivosProntos(formulario);
    await andar();

    assert.deepEqual(formulario.reenvios, [botao]);
});

test('o botão que saiu do formulário não vai no reenvio', async () => {
    const formulario = formularioFalso();
    const reduzindo = trabalho();

    marcarOcupado(formulario, reduzindo.promessa);
    segurarEnvio(eventoFalso(formulario, { form: null }));

    reduzindo.resolver();
    await andar();

    assert.deepEqual(formulario.reenvios, [undefined]);
});

test('o trabalho que falha também libera o formulário', async () => {
    const formulario = formularioFalso();
    const reduzindo = trabalho();

    marcarOcupado(formulario, reduzindo.promessa).catch(() => {});
    segurarEnvio(eventoFalso(formulario));

    reduzindo.rejeitar(new Error('sem memória'));
    await andar();

    assert.equal(formulario.reenvios.length, 1);

    const depois = eventoFalso(formulario);
    segurarEnvio(depois);

    assert.equal(depois.prevenido, false);
});

test('arquivosProntos espera o trabalho que entrou durante a espera', async () => {
    const formulario = formularioFalso();
    const primeiro = trabalho();
    const segundo = trabalho();
    let pronto = false;

    marcarOcupado(formulario, primeiro.promessa);
    arquivosProntos(formulario).then(() => {
        pronto = true;
    });

    marcarOcupado(formulario, segundo.promessa);
    primeiro.resolver();
    await andar();

    assert.equal(pronto, false);

    segundo.resolver();
    await andar();

    assert.equal(pronto, true);
});

test('arquivosProntos sem formulário, ou sem trabalho, resolve na hora', async () => {
    await arquivosProntos(null);
    await arquivosProntos(formularioFalso());
});

test('marcarOcupado sem formulário só devolve o trabalho', async () => {
    assert.equal(await marcarOcupado(null, Promise.resolve('feito')), 'feito');
});

test('dois Salvar durante o trabalho reenviam uma vez só, com o último botão', async () => {
    const formulario = formularioFalso();
    const primeiro = { form: formulario };
    const segundo = { form: formulario };
    const reduzindo = trabalho();

    marcarOcupado(formulario, reduzindo.promessa);
    segurarEnvio(eventoFalso(formulario, primeiro));
    segurarEnvio(eventoFalso(formulario, segundo));

    reduzindo.resolver();
    await andar();

    assert.deepEqual(formulario.reenvios, [segundo]);
});
