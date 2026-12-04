/*
 * A espiada da barra recolhida (resources/js/espiada.js): com o botão dentro
 * da barra (`x-ui.sidebar collapsible`), o mouse por cima da barra recolhida a
 * abre por cima da tela, e ela volta a recolher quando o mouse sai. Roda com
 * `npm test`, sem navegador — aqui, as regras do tempo; o DOM só põe e tira o
 * `data-espiando`.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { criarEspiada, ESPIADA_ABRE, ESPIADA_FECHA } from '../../resources/js/espiada.js';

/* Um relógio de mentira: os `setTimeout` só rodam quando o teste anda o tempo. */
function relogioFalso() {
    let agora = 0;
    let proximo = 1;
    const esperas = new Map();

    return {
        setTimeout(funcao, ms) {
            esperas.set(proximo, { funcao, quando: agora + ms });

            return proximo++;
        },
        clearTimeout(id) {
            esperas.delete(id);
        },
        andar(ms) {
            agora += ms;

            for (const [id, espera] of [...esperas]) {
                if (espera.quando <= agora) {
                    esperas.delete(id);
                    espera.funcao();
                }
            }
        },
    };
}

function montar({ recolhida = true } = {}) {
    const relogio = relogioFalso();
    const estado = { espiando: false, recolhida };
    const espiada = criarEspiada({
        mostrar: () => { estado.espiando = true; },
        esconder: () => { estado.espiando = false; },
        pode: () => estado.recolhida,
        relogio,
    });

    return { relogio, estado, espiada };
}

test('o mouse por cima da barra recolhida a abre, depois de um instante', () => {
    const { relogio, estado, espiada } = montar();

    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE - 1);
    assert.equal(estado.espiando, false);

    relogio.andar(1);
    assert.equal(estado.espiando, true);
});

test('o mouse que só passa pela barra não a abre', () => {
    const { relogio, estado, espiada } = montar();

    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE / 2);
    espiada.mouseSaiu();
    relogio.andar(ESPIADA_ABRE * 2);

    assert.equal(estado.espiando, false);
});

test('o mouse que sai fecha a barra, e o que volta a tempo a mantém aberta', () => {
    const { relogio, estado, espiada } = montar();

    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE);

    espiada.mouseSaiu();
    relogio.andar(ESPIADA_FECHA / 2);
    espiada.mouseEntrou();
    relogio.andar(ESPIADA_FECHA * 2);
    assert.equal(estado.espiando, true);

    espiada.mouseSaiu();
    relogio.andar(ESPIADA_FECHA);
    assert.equal(estado.espiando, false);
});

test('a barra aberta não espia: o mouse por cima não faz nada', () => {
    const { relogio, estado, espiada } = montar({ recolhida: false });

    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE * 2);

    assert.equal(estado.espiando, false);
});

test('recolher pelo botão fecha na hora, e só volta a espiar depois que o mouse sai e entra', () => {
    const { relogio, estado, espiada } = montar({ recolhida: false });

    // O mouse está em cima do botão, dentro da barra aberta.
    espiada.mouseEntrou();
    estado.recolhida = true;
    espiada.alternou(true);
    relogio.andar(ESPIADA_ABRE * 2);
    assert.equal(estado.espiando, false);

    // Um mouseenter repetido, sem ter saído, ainda não abre.
    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE * 2);
    assert.equal(estado.espiando, false);

    espiada.mouseSaiu();
    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE);
    assert.equal(estado.espiando, true);
});

test('fixar a barra aberta pelo botão tira a espiada', () => {
    const { relogio, estado, espiada } = montar();

    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE);
    assert.equal(estado.espiando, true);

    estado.recolhida = false;
    espiada.alternou(false);
    assert.equal(estado.espiando, false);

    // Aberta de vez, sair e entrar não a faz espiar.
    espiada.mouseSaiu();
    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE * 2);
    assert.equal(estado.espiando, false);
});

test('pelo teclado, o foco na barra a abre na hora e a saída do foco a fecha', () => {
    const { relogio, estado, espiada } = montar();

    espiada.focoEntrou();
    assert.equal(estado.espiando, true);

    espiada.focoSaiu();
    relogio.andar(0);
    assert.equal(estado.espiando, false);
});

test('o foco dentro segura a barra aberta quando o mouse sai, e recolher pelo teclado a mantém à vista', () => {
    const { relogio, estado, espiada } = montar();

    espiada.focoEntrou();
    espiada.mouseEntrou();
    espiada.mouseSaiu();
    relogio.andar(ESPIADA_FECHA * 2);
    assert.equal(estado.espiando, true);

    // Pinada pelo teclado (Enter no botão) e recolhida de novo: o foco segue no botão, que precisa continuar à vista.
    estado.recolhida = false;
    espiada.alternou(false);
    estado.recolhida = true;
    espiada.alternou(true);
    assert.equal(estado.espiando, true);
});

test('fechar tira a espiada e esquece o que estava esperando', () => {
    const { relogio, estado, espiada } = montar();

    espiada.mouseEntrou();
    relogio.andar(ESPIADA_ABRE);
    espiada.fechar();
    assert.equal(estado.espiando, false);

    espiada.mouseSaiu();
    espiada.mouseEntrou();
    espiada.fechar();
    relogio.andar(ESPIADA_ABRE * 2);
    assert.equal(estado.espiando, false);
});
