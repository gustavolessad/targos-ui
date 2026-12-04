/*
 * A dica (<x-ui.tooltip>).
 *
 * A de hover aparece só pelo CSS; daqui sai o lado onde ela cabe. A que
 * abre no clique (`trigger="click"`) também passa por aqui: clicar no item
 * liga/desliga `data-aberta` no envelope (o CSS mostra a bolha); clicar
 * fora ou apertar Esc fecha. Só uma aberta por vez.
 */

/* O vão entre o item e a bolha (o `mb-2`/`mt-2`/`ms-2`/`me-2` do componente). */
const VAO = 8;

/* O quanto a bolha fica longe da borda da janela. */
const MARGEM = 8;

const OPOSTO = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/**
 * Para que lado a dica abre: o pedido (`side`), salvo quando ela não cabe
 * ali e do lado oposto há mais espaço — a regra do menu (`ladoDoMenu`) e
 * do calendário (`encaixeVertical`), nos quatro lados.
 *
 * `espaco` é o livre na janela a partir do item, por lado; `largura` e
 * `altura`, as da bolha.
 */
export function ladoDaDica({ pedido, largura, altura, espaco }) {
    const tamanho = pedido === 'top' || pedido === 'bottom' ? altura : largura;
    const oposto = OPOSTO[pedido];

    return espaco[pedido] < tamanho + VAO + MARGEM && espaco[oposto] > espaco[pedido] ? oposto : pedido;
}

/**
 * Quanto a bolha anda no outro eixo para não passar da borda da janela:
 * centrada no item, a dica de cima de um item colado à direita sairia da
 * tela e esticaria a página para o lado.
 *
 * `inicio` e `fim` são as bordas do item nesse eixo; `tamanho`, o da
 * bolha; `janela`, o da janela. Negativo anda para a esquerda (ou para
 * cima). Maior que a janela, a bolha começa na margem da esquerda.
 */
export function desvioDaDica({ inicio, fim, tamanho, janela }) {
    const comeco = (inicio + fim) / 2 - tamanho / 2;

    if (comeco < MARGEM) {
        return MARGEM - comeco;
    }

    const final = comeco + tamanho;

    if (final > janela - MARGEM) {
        return Math.max(MARGEM - comeco, janela - MARGEM - final);
    }

    return 0;
}

/*
 * Põe a bolha do lado onde ela cabe, antes de ela aparecer.
 *
 * Do lado pedido, perto da borda da janela, a bolha nascia fora dela e
 * esticava a página: a barra de rolagem aparecia só enquanto o mouse
 * estava em cima. O lado vem do `data-lado` da bolha, que o CSS lê; o
 * pedido fica guardado em `data-lado-pedido`, e cada entrada recomeça
 * dele — a janela pode ter rolado desde a última vez.
 */
export function encaixarDica(dica) {
    const bolha = dica.querySelector(':scope > [data-lado]');

    if (! bolha) {
        return;
    }

    bolha.dataset.ladoPedido ??= bolha.dataset.lado;

    const pedido = bolha.dataset.ladoPedido;
    const seta = bolha.querySelector(':scope > [data-dica-seta]');

    bolha.dataset.lado = pedido;

    for (const elemento of [bolha, seta]) {
        elemento?.style.removeProperty('margin-left');
        elemento?.style.removeProperty('margin-top');
    }

    // Escondida, a bolha não tem tamanho: aparece só para a medida, no mesmo quadro.
    bolha.style.display = 'block';

    const largura = bolha.offsetWidth;
    const altura = bolha.offsetHeight;

    bolha.style.removeProperty('display');

    // A área visível sem as barras de rolagem, como no floating.js.
    const janela = document.documentElement;
    const item = dica.getBoundingClientRect();

    // `left` e `right` do componente são lógicos (`end-full`, `start-full`): no RTL, trocam de lado na tela.
    const rtl = getComputedStyle(dica).direction === 'rtl';
    const esquerda = item.left;
    const direita = janela.clientWidth - item.right;

    const lado = ladoDaDica({
        pedido,
        largura,
        altura,
        espaco: {
            top: item.top,
            bottom: janela.clientHeight - item.bottom,
            left: rtl ? direita : esquerda,
            right: rtl ? esquerda : direita,
        },
    });

    bolha.dataset.lado = lado;

    const deitada = lado === 'top' || lado === 'bottom';

    const desvio = deitada
        ? desvioDaDica({ inicio: item.left, fim: item.right, tamanho: largura, janela: janela.clientWidth })
        : desvioDaDica({ inicio: item.top, fim: item.bottom, tamanho: altura, janela: janela.clientHeight });

    if (desvio !== 0) {
        // A bolha anda, e a seta volta o mesmo tanto: continua apontando para o item.
        const margem = deitada ? 'margin-left' : 'margin-top';

        bolha.style.setProperty(margem, `${desvio}px`);
        seta?.style.setProperty(margem, `${-desvio}px`);
    }
}

function fecharTodas(exceto = null) {
    document.querySelectorAll('[data-dica-clique][data-aberta]').forEach((dica) => {
        if (dica !== exceto) {
            fechar(dica);
        }
    });
}

function gatilho(dica) {
    return dica.querySelector('button, a, [tabindex]');
}

function fechar(dica) {
    delete dica.dataset.aberta;
    gatilho(dica)?.setAttribute('aria-expanded', 'false');
}

function abrir(dica) {
    fecharTodas(dica);
    encaixarDica(dica);
    dica.dataset.aberta = '';
    gatilho(dica)?.setAttribute('aria-expanded', 'true');
}

export function ligarDicas(raiz = document) {
    raiz.querySelectorAll('[data-dica-clique]').forEach((dica, indice) => {
        if (dica.dataset.dicaLigada) {
            return;
        }

        dica.dataset.dicaLigada = '1';

        // O item anuncia a dica ao leitor de tela.
        const bolha = dica.querySelector('[role="tooltip"]');
        const alvo = gatilho(dica);

        if (bolha && alvo) {
            bolha.id ||= `dica-${indice}-${Math.random().toString(36).slice(2, 7)}`;
            alvo.setAttribute('aria-describedby', bolha.id);
            alvo.setAttribute('aria-expanded', 'false');
        }

        dica.addEventListener('click', (evento) => {
            // Clique dentro da bolha (selecionar texto) não fecha.
            if (bolha?.contains(evento.target)) {
                return;
            }

            if ('aberta' in dica.dataset) {
                fechar(dica);
            } else {
                abrir(dica);
            }
        });
    });
}

/*
 * Uma vez só, para a página inteira.
 *
 * Fora do navegador (os testes, no Node) não há `document`: o
 * repeater.js importa este módulo, e o teste das regras dele não
 * carregaria.
 */
if (typeof document !== 'undefined') {
    document.addEventListener('click', (evento) => {
        if (! evento.target.closest('[data-dica-clique]')) {
            fecharTodas();
        }
    });

    document.addEventListener('keydown', (evento) => {
        if (evento.key === 'Escape') {
            fecharTodas();
        }
    });

    /*
     * A de hover: o lado é escolhido quando o mouse (ou o foco) entra no
     * envelope. Andar dentro dele — do item para a bolha do menu — não
     * escolhe de novo: a bolha não pula embaixo do mouse.
     */
    const aoEntrar = (evento) => {
        const dica = evento.target.closest?.('[data-dica]');

        if (dica && ! dica.contains(evento.relatedTarget) && ! ('dicaClique' in dica.dataset)) {
            encaixarDica(dica);
        }
    };

    document.addEventListener('mouseover', aoEntrar);
    document.addEventListener('focusin', aoEntrar);
}
