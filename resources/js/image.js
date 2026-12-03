/*
 * A imagem com prévia (<x-ui.image>): o logo da marca, o banner do catálogo.
 *
 * O `<input type="file">` nativo continua sendo o campo do formulário,
 * escondido (sr-only) como no arquivo (file.js). O quadro tracejado é o
 * rótulo dele, e é também a prévia. Aqui:
 *
 * - a escolha (pela janela ou soltando a imagem no quadro) aparece no
 *   quadro na hora, por uma URL local (`URL.createObjectURL`), solta
 *   quando a escolha muda;
 * - com `data-imagem-reduzir`, a foto é reduzida antes (reduce.js), e o
 *   Salvar espera por ela (ocupados.js);
 * - o tipo e o tamanho são conferidos como no arquivo, com as mesmas
 *   funções: o que não passa ganha o erro embaixo e a escolha volta à
 *   que havia antes dela;
 * - o remover desfaz a escolha e, havendo imagem gravada, põe em 1 o
 *   escondido `{name}_remove` — é por ele que o servidor sabe que a
 *   gravada deve sair. Escolher um arquivo o volta a 0.
 *
 * A cada mudança, o nativo dispara `ui:imagem` (sobe pelo DOM), com
 * `detail.arquivo` (o `File` escolhido, já reduzido, ou null) e
 * `detail.removida` (se a gravada vai ser tirada ao salvar).
 */
import { limparErroDoCampo, mostrarErroNoCampo } from './errors.js';
import { conferirArquivos, tamanhoLegivel } from './file.js';
import { reduzirImagem } from './reduce.js';
import { ligarArrastar } from './arrastar.js';
import { marcarOcupado } from './ocupados.js';

/** Uma `FileList` com um arquivo só (só o `DataTransfer` sabe montar uma); null sem ele. */
function listaCom(arquivo) {
    if (typeof DataTransfer !== 'function') {
        return null;
    }

    const transferencia = new DataTransfer();
    transferencia.items.add(arquivo);

    return transferencia.files;
}

function montar(envelope, { reduzir }) {
    const caixa = envelope.querySelector('[data-imagem-nativo-caixa]');
    const nativo = envelope.querySelector('[data-imagem-nativo]');
    const area = envelope.querySelector('[data-imagem-area]');
    const imagem = envelope.querySelector('[data-imagem-previa] img');
    const vazio = envelope.querySelector('[data-imagem-vazio]');

    // Marcação que não é a do Blade (escrita à mão, de outra versão): fica o nativo, sem quebrar a tela.
    if (envelope.dataset.imagemLigado || ! caixa || ! nativo || ! area || ! imagem || ! vazio) {
        return;
    }

    envelope.dataset.imagemLigado = '1';

    const remover = envelope.querySelector('[data-imagem-remover]');
    const removerFlag = envelope.querySelector('[data-imagem-remover-flag]');
    const nome = envelope.querySelector('[data-imagem-nome]');
    const preparando = envelope.querySelector('[data-imagem-preparando]');

    // A imagem que veio do servidor; e o `{name}_remove` como o Blade o desenhou (1 quando volta de um erro).
    let gravada = envelope.dataset.imagemGravada || null;
    const obrigatoria = envelope.dataset.imagemObrigatoria !== undefined;
    const flagInicial = removerFlag?.value ?? '0';
    const accept = nativo.getAttribute('accept');
    const lado = Number(envelope.dataset.imagemReduzir) > 0 ? Number(envelope.dataset.imagemReduzir) : null;

    let escolhido = null;
    let urlLocal = null;

    caixa.classList.add('sr-only');

    const removida = () => removerFlag?.value === '1';

    // A URL local segura o arquivo na memória até ser solta.
    const soltar = () => {
        if (urlLocal) {
            URL.revokeObjectURL(urlLocal);
            urlLocal = null;
        }

        escolhido = null;
    };

    const escolher = (arquivo) => {
        soltar();
        escolhido = arquivo;
        urlLocal = URL.createObjectURL(arquivo);
    };

    const desenhar = () => {
        const fonte = escolhido ? urlLocal : (gravada && ! removida() ? gravada : null);

        if (fonte !== null && imagem.getAttribute('src') !== fonte) {
            imagem.src = fonte;
        }

        imagem.hidden = fonte === null;
        vazio.hidden = fonte !== null;

        if (remover) {
            remover.hidden = fonte === null;
        }

        nome.textContent = escolhido ? `${escolhido.name} · ${tamanhoLegivel(escolhido.size)}` : '';
        nome.title = escolhido ? escolhido.name : '';
        nome.hidden = ! escolhido;

        // Obrigatória, o navegador só cobra o arquivo quando não há imagem nenhuma: a gravada à vista vale.
        if (obrigatoria) {
            nativo.required = fonte === null;
        }
    };

    const avisar = () => {
        nativo.dispatchEvent(new CustomEvent('ui:imagem', {
            bubbles: true,
            detail: { arquivo: escolhido, removida: removida() },
        }));
    };

    /** O nativo volta a ter o que estava escolhido (ou nada). */
    const devolver = (anterior) => {
        const lista = anterior ? listaCom(anterior) : null;

        if (lista) {
            nativo.files = lista;

            return;
        }

        // Vazio: a lista vazia (quando dá para montar uma) e o `value`, que é o que esvazia de fato no navegador.
        if (typeof DataTransfer === 'function') {
            nativo.files = new DataTransfer().files;
        }

        nativo.value = '';
    };

    /** A imagem conferida (e reduzida) entra no quadro; a recusada deixa o que havia antes dela. */
    const aceitar = (arquivo, anterior) => {
        const problema = conferirArquivos([arquivo], { accept, max: envelope.dataset.imagemMax });

        if (problema) {
            mostrarErroNoCampo(nativo, problema);
            devolver(anterior);

            if (! anterior || ! listaCom(anterior)) {
                soltar();
            }

            desenhar();

            return;
        }

        limparErroDoCampo(nativo);

        if (arquivo !== anterior) {
            escolher(arquivo);
        }

        // O nativo leva a que vai ser enviada: a reduzida, ou a solta no quadro.
        const lista = listaCom(arquivo);

        if (lista) {
            nativo.files = lista;
        }

        // Uma imagem nova substitui a gravada: não há o que remover.
        if (removerFlag) {
            removerFlag.value = '0';
        }

        desenhar();
        avisar();
    };

    let fila = Promise.resolve();
    let pendentes = 0;

    const receber = (arquivo) => {
        // A janela cancelada (nada escolhido): fica o que estava.
        if (! arquivo) {
            devolver(escolhido);

            return;
        }

        const anterior = escolhido;

        if (! lado) {
            aceitar(arquivo, anterior);

            return;
        }

        const fazer = async () => {
            try {
                aceitar(await reduzir(arquivo, { lado, accept, max: envelope.dataset.imagemMax }), escolhido);
            } finally {
                pendentes -= 1;
                preparando.hidden = pendentes === 0;
            }
        };

        pendentes += 1;
        preparando.hidden = false;

        // A fila vazia começa já; senão, depois da anterior.
        const trabalho = pendentes === 1 ? fazer() : fila.then(fazer);

        fila = trabalho.catch(() => {});

        // Enquanto reduz, o Salvar espera (ocupados.js).
        marcarOcupado(nativo.form, fila);
    };

    nativo.addEventListener('change', () => receber(nativo.files?.[0] ?? null));

    // Sem `DataTransfer` não há como pôr no nativo a imagem solta: o quadro só abre a janela.
    if (typeof DataTransfer === 'function') {
        ligarArrastar(area, {
            aoSoltar: (arquivos) => receber(arquivos[0] ?? null),
            desligado: () => nativo.disabled,
        });
    }

    remover?.addEventListener('click', () => {
        if (nativo.disabled) {
            return;
        }

        devolver(null);
        soltar();

        // Sem gravada, remover só desfaz a escolha: o servidor não tem o que apagar.
        if (gravada && removerFlag) {
            removerFlag.value = '1';
        }

        limparErroDoCampo(nativo);
        desenhar();

        // O botão sumiu com a imagem: o foco vai para o campo, e quem usa o teclado segue de onde estava.
        nativo.focus();

        avisar();
    });

    /*
     * O `reset` do formulário esvazia o nativo sem `change`, e não
     * devolve o escondido ao valor do começo (num `type="hidden"`, o
     * valor gravado pelo script vira o padrão): os dois voltam aqui.
     */
    nativo.form?.addEventListener('reset', () => {
        setTimeout(() => {
            soltar();
            devolver(null);

            if (removerFlag) {
                removerFlag.value = flagInicial;
            }

            limparErroDoCampo(nativo);
            desenhar();
        });
    });

    /*
     * Um modal de imagem que serve a várias linhas (a logo de cada marca)
     * precisa trocar a gravada depois de montado: `definirImagemGravada`
     * manda a nova por este evento, e o quadro volta ao estado inicial
     * com ela — sem escolha, sem remoção pedida.
     */
    envelope.addEventListener('ui:imagem-gravada', (evento) => {
        gravada = evento.detail?.src || null;

        soltar();
        devolver(null);

        if (removerFlag) {
            removerFlag.value = '0';
        }

        limparErroDoCampo(nativo);
        desenhar();
    });

    // O navegador pode devolver a escolha ao voltar para a página: ela aparece no quadro.
    const devolvido = nativo.files?.[0];

    if (devolvido && ! conferirArquivos([devolvido], { accept, max: envelope.dataset.imagemMax })) {
        escolher(devolvido);
    }

    desenhar();
}

/**
 * Troca a imagem gravada de um `<x-ui.image>` já montado (`envelope` é
 * o `[data-imagem]`): o quadro passa a mostrar `src` (ou o vazio, com
 * `null`), sem escolha e sem remoção pedida.
 */
export function definirImagemGravada(envelope, src) {
    envelope.dataset.imagemGravada = src ?? '';
    envelope.dispatchEvent(new CustomEvent('ui:imagem-gravada', { detail: { src: src ?? null } }));
}

/**
 * Liga os `<x-ui.image>` dentro de `raiz`. `reduzir` é quem reduz a
 * foto (`reduzirImagem`, de reduce.js); os testes passam outro.
 */
export function ligarImagens(raiz = document, { reduzir = reduzirImagem } = {}) {
    raiz.querySelectorAll('[data-imagem]').forEach((envelope) => montar(envelope, { reduzir }));
}
