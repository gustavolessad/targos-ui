/*
 * Para que lado abre o que abre por cima da tela: o menu do dropdown
 * (resources/js/dropdown.js), o painel do select e do calendário
 * (resources/js/floating.js) e a dica (resources/js/tooltip.js). Roda com
 * `npm test`, sem navegador.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { ladoDoMenu } from '../../resources/js/dropdown.js';
import { encaixeVertical } from '../../resources/js/floating.js';
import { desvioDaDica, ladoDaDica } from '../../resources/js/tooltip.js';

test('menu abre para baixo quando cabe', () => {
    assert.equal(ladoDoMenu({ natural: 'bottom', altura: 200, acima: 300, abaixo: 500 }), 'bottom');
});

test('menu no pé da janela vira para cima', () => {
    assert.equal(ladoDoMenu({ natural: 'bottom', altura: 233, acima: 793, abaixo: 60 }), 'top');
});

test('menu que não cabe embaixo fica embaixo se em cima há menos espaço ainda', () => {
    assert.equal(ladoDoMenu({ natural: 'bottom', altura: 400, acima: 50, abaixo: 300 }), 'bottom');
});

test('menu pedido para cima vira para baixo no alto da janela', () => {
    assert.equal(ladoDoMenu({ natural: 'top', altura: 200, acima: 40, abaixo: 600 }), 'bottom');
    assert.equal(ladoDoMenu({ natural: 'top', altura: 200, acima: 400, abaixo: 600 }), 'top');
});

test('a folga entre o botão e a lista entra na conta', () => {
    // 200 de lista + 6 de folga + 8 de margem = 214 para caber.
    assert.equal(ladoDoMenu({ natural: 'bottom', altura: 200, acima: 500, abaixo: 214 }), 'bottom');
    assert.equal(ladoDoMenu({ natural: 'bottom', altura: 200, acima: 500, abaixo: 213 }), 'top');
});

test('painel abre embaixo do campo quando cabe', () => {
    assert.deepEqual(encaixeVertical({ topo: 100, base: 140, altura: 300, janela: 900, folga: 6 }), { top: 146 });
});

test('painel no pé da janela abre para cima, preso pela base', () => {
    assert.deepEqual(encaixeVertical({ topo: 800, base: 840, altura: 300, janela: 900, folga: 6 }), { bottom: 106 });
});

test('painel que não cabe em nenhum lado fica inteiro na janela', () => {
    // Campo no meio de uma janela baixa: 385 de calendário não cabem nem acima (380) nem abaixo (348).
    const acima = encaixeVertical({ topo: 380, base: 420, altura: 385, janela: 768, folga: 6 });
    assert.deepEqual(acima, { top: 8 });

    // Mais espaço embaixo, e ainda assim não cabe: sobe até caber.
    const abaixo = encaixeVertical({ topo: 300, base: 340, altura: 385, janela: 700, folga: 6 });
    assert.deepEqual(abaixo, { top: 307 });
    assert.ok(abaixo.top + 385 <= 700 - 8);
});

test('painel mais alto que a janela começa no alto dela', () => {
    assert.deepEqual(encaixeVertical({ topo: 100, base: 140, altura: 600, janela: 500, folga: 6 }), { top: 8 });
});

/* A dica: o espaço livre na janela a partir do item, por lado. */
const espaco = (top, bottom, left, right) => ({ top, bottom, left, right });

test('dica que cabe fica no lado pedido', () => {
    assert.equal(ladoDaDica({ pedido: 'bottom', largura: 200, altura: 110, espaco: espaco(300, 400, 500, 500) }), 'bottom');
    assert.equal(ladoDaDica({ pedido: 'right', largura: 200, altura: 110, espaco: espaco(300, 400, 500, 500) }), 'right');
});

test('dica pedida embaixo, no pé da janela, vira para cima', () => {
    assert.equal(ladoDaDica({ pedido: 'bottom', largura: 200, altura: 110, espaco: espaco(600, 40, 500, 500) }), 'top');
});

test('dica pedida em cima, no alto da janela, vira para baixo', () => {
    assert.equal(ladoDaDica({ pedido: 'top', largura: 200, altura: 110, espaco: espaco(20, 700, 500, 500) }), 'bottom');
});

test('dica pedida à direita, na borda direita, vira para a esquerda, e o contrário', () => {
    assert.equal(ladoDaDica({ pedido: 'right', largura: 250, altura: 40, espaco: espaco(300, 300, 900, 100) }), 'left');
    assert.equal(ladoDaDica({ pedido: 'left', largura: 250, altura: 40, espaco: espaco(300, 300, 30, 900) }), 'right');
});

test('dica que não cabe em lado nenhum fica no pedido se o outro tem menos espaço', () => {
    assert.equal(ladoDaDica({ pedido: 'bottom', largura: 200, altura: 400, espaco: espaco(100, 200, 500, 500) }), 'bottom');
});

test('o vão entre o item e a dica e a margem da janela entram na conta', () => {
    // 110 de dica + 8 de vão + 8 de margem = 126 para caber.
    assert.equal(ladoDaDica({ pedido: 'bottom', largura: 200, altura: 110, espaco: espaco(600, 126, 500, 500) }), 'bottom');
    assert.equal(ladoDaDica({ pedido: 'bottom', largura: 200, altura: 110, espaco: espaco(600, 125, 500, 500) }), 'top');
});

test('dica centrada que cabe na janela não anda', () => {
    assert.equal(desvioDaDica({ inicio: 400, fim: 480, tamanho: 200, janela: 1024 }), 0);
});

test('dica perto da borda direita anda para a esquerda até caber', () => {
    // Centrada no item (990), iria de 890 a 1090; a janela acaba em 1024 - 8.
    assert.equal(desvioDaDica({ inicio: 980, fim: 1000, tamanho: 200, janela: 1024 }), -74);
});

test('dica perto da borda esquerda anda para a direita até caber', () => {
    assert.equal(desvioDaDica({ inicio: 0, fim: 20, tamanho: 200, janela: 1024 }), 98);
});

test('dica maior que a janela começa na margem da esquerda', () => {
    assert.equal(desvioDaDica({ inicio: 900, fim: 1000, tamanho: 1200, janela: 1000 }), -342);
});