/*
 * A espiada da barra lateral recolhida (sidebar.js, `x-ui.sidebar collapsible`):
 * quando ela abre e fecha por cima da tela. Só as regras do tempo, sem DOM —
 * num arquivo à parte para o teste rodar sem navegador (o sidebar.js importa
 * o layers.js, que mexe no `window` ao carregar).
 */

/* O mouse que só atravessa a barra não a abre; o que sai por um instante não a fecha. */
export const ESPIADA_ABRE = 150;
export const ESPIADA_FECHA = 150;

/**
 * A espiada da barra recolhida: quando ela abre e fecha por cima da tela.
 *
 * `mostrar` e `esconder` põem e tiram o `data-espiando`; `pode` diz se a
 * barra está recolhida no computador. Só regras do tempo, sem DOM — os
 * eventos da barra chamam os métodos.
 *
 * - O mouse abre depois de `ESPIADA_ABRE` e fecha `ESPIADA_FECHA` depois
 *   de sair; o foco do teclado abre na hora e fecha ao sair da barra.
 * - Recolher pelo botão fecha na hora: o mouse está em cima dele, e a barra
 *   abriria de novo debaixo do clique. Ela só volta a espiar depois que o
 *   mouse sai e entra. Pelo teclado, o foco segue no botão, e a barra fica
 *   à vista.
 */
export function criarEspiada({ mostrar, esconder, pode, relogio = globalThis }) {
    let aberta = false;
    let mouse = false;
    let foco = false;
    let segurando = false;
    let espera = null;

    const parar = () => {
        relogio.clearTimeout(espera);
        espera = null;
    };

    const abrir = () => {
        parar();

        if (! aberta) {
            aberta = true;
            mostrar();
        }
    };

    const fechar = () => {
        parar();

        if (aberta) {
            aberta = false;
            esconder();
        }
    };

    const depois = (acao, ms) => {
        parar();
        espera = relogio.setTimeout(acao, ms);
    };

    return {
        mouseEntrou() {
            mouse = true;

            if (aberta) {
                parar();
            } else if (! segurando && pode()) {
                depois(abrir, ESPIADA_ABRE);
            }
        },

        mouseSaiu() {
            mouse = false;
            segurando = false;

            if (! aberta) {
                parar();
            } else if (! foco) {
                depois(fechar, ESPIADA_FECHA);
            }
        },

        focoEntrou() {
            foco = true;

            if (pode()) {
                abrir();
            }
        },

        focoSaiu() {
            foco = false;

            if (! mouse) {
                fechar();
            }
        },

        /** O botão recolheu (`true`) ou fixou a barra aberta (`false`). */
        alternou(recolheu) {
            fechar();
            segurando = false;

            if (recolheu && foco) {
                abrir();
            } else if (recolheu) {
                segurando = mouse;
            }
        },

        /** A janela mudou: a barra volta ao que está escolhido. */
        fechar() {
            fechar();
            segurando = false;
        },
    };
}
