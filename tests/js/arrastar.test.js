/*
 * O arrastar e soltar dos campos de envio (resources/js/arrastar.js): a
 * contagem de entradas e saídas, que decide quando o quadro acende e
 * apaga. Roda com `npm test`.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { contadorDeArrasto } from '../../resources/js/arrastar.js';

test('contadorDeArrasto: só sai quando sai de todos os filhos', () => {
    const contador = contadorDeArrasto();

    assert.equal(contador.entrou(), true);
    assert.equal(contador.entrou(), false);
    assert.equal(contador.saiu(), false);
    assert.equal(contador.saiu(), true);
});

test('contadorDeArrasto: zerar volta ao começo, e sair a mais não fica negativo', () => {
    const contador = contadorDeArrasto();

    contador.entrou();
    contador.entrou();
    contador.zerar();

    assert.equal(contador.entrou(), true);
    assert.equal(contador.saiu(), true);
    assert.equal(contador.saiu(), false);
    assert.equal(contador.entrou(), true);
});
