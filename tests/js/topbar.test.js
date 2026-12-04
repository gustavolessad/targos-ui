/*
 * A altura da barra de cima (resources/js/topbar.js): a medida que vai para
 * `--altura-barra-superior`. Roda com `npm test`, sem navegador.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { alturaDaBarra } from '../../resources/js/topbar.js';

const barraDe = (altura) => ({ getBoundingClientRect: () => ({ height: altura }) });

test('mede a barra em pixels inteiros', () => {
    assert.equal(alturaDaBarra(barraDe(56)), '56px');
    assert.equal(alturaDaBarra(barraDe(104.4)), '104px');
    assert.equal(alturaDaBarra(barraDe(152.6)), '153px');
});
