// --- A altura da barra de cima ---

/*
 * A `x-ui.topbar` não tem mais altura fixa (1.18.1): a barra secundária
 * aparece com as abas, as ações ou o "Filtros" da tela, e abaixo do `lg` os
 * botões descem para uma linha própria. A altura de verdade vai para a
 * variável `--altura-barra-superior` do <html>, que o `x-ui.content` desconta
 * do `min-h` (a página curta não rola) e o `scroll-padding-top` usa (o campo
 * com erro para abaixo da barra, e não por baixo).
 *
 * Sem JavaScript, ou antes dele, vale a reserva de 3.5rem: a barra sem a
 * secundária.
 */

export function alturaDaBarra(barra) {
    return `${Math.round(barra.getBoundingClientRect().height)}px`;
}

export function ligarBarraSuperior(raiz = document) {
    const barra = raiz.querySelector('[data-barra-superior]');

    if (! barra) {
        return;
    }

    const html = document.documentElement;
    const medir = () => html.style.setProperty('--altura-barra-superior', alturaDaBarra(barra));

    medir();

    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(medir).observe(barra);
    }
}
