/*
 * O arquivo (<x-ui.file>): um ou vários.
 *
 * O `<input type="file">` nativo continua sendo o campo do formulário;
 * aqui ele fica visualmente escondido (sr-only, para a validação do
 * navegador ainda apontar para ele, e no Tab: é ele que recebe o foco)
 * e o botão ao lado — o `<label for>` dele — abre a janela de escolha.
 * Ao lado do botão, o que foi escolhido: "nota.xml (12 KB)", ou
 * "3 arquivos (1,2 MB)".
 *
 * Ao escolher, confere o tipo (`accept`) e o tamanho (`max`, em MB): o
 * que não passa ganha o erro embaixo do campo e a escolha é desfeita.
 * É aviso antes do envio, e não validação — o `accept` não impede quem
 * escolhe "Todos os arquivos", e o servidor confere de novo.
 *
 * Depois de conferir, o nativo dispara `ui:arquivos` (sobe pelo DOM),
 * com `detail.arquivos`: a lista do que ficou escolhido, vazia quando a
 * escolha foi recusada.
 *
 * A imagem com prévia (<x-ui.image>, image.js) confere do mesmo jeito,
 * com as funções daqui.
 */
import { limparErroDoCampo, mostrarErroNoCampo } from './errors.js';
import { megabytes, reduzirArquivos } from './reduce.js';
import { ligarArrastar } from './arrastar.js';
import { marcarOcupado } from './ocupados.js';

const UNIDADES = ['KB', 'MB', 'GB', 'TB'];

/** Uma casa abaixo de 10 ("1,2 MB"), nenhuma dali para cima ("12 KB"): o que a lista de arquivos de qualquer sistema mostra. */
function casasDe(valor) {
    return valor < 10 ? 1 : 0;
}

function arredondar(valor) {
    const fator = 10 ** casasDe(valor);

    return Math.round(valor * fator) / fator;
}

/**
 * O tamanho para gente ler: 12288 → "12 KB", 1258291 → "1,2 MB",
 * 500 → "500 bytes".
 *
 * Em potências de 1024, como o Laravel conta o `max` de um arquivo
 * (`max:10240` são 10 MB).
 */
export function tamanhoLegivel(bytes) {
    const total = Number(bytes);

    if (! Number.isFinite(total) || total < 1024) {
        const inteiro = Number.isFinite(total) && total > 0 ? Math.round(total) : 0;

        return `${inteiro} ${inteiro === 1 ? 'byte' : 'bytes'}`;
    }

    let valor = total / 1024;
    let unidade = 0;

    // Sobe de unidade quando o número arredondado já chegaria a 1024: 1023,9 KB é "1 MB", não "1.024 KB".
    while (unidade < UNIDADES.length - 1 && arredondar(valor) >= 1024) {
        valor /= 1024;
        unidade += 1;
    }

    const texto = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casasDe(valor) }).format(valor);

    return `${texto} ${UNIDADES[unidade]}`;
}

/**
 * Se o arquivo está no `accept` do campo: `aceita(arquivo, '.xml,text/xml')`.
 *
 * Cada item do `accept` vale como no HTML: `.xml` pela extensão do nome,
 * `image/*` pela família do tipo, `text/xml` pelo tipo exato. Sem
 * `accept`, tudo passa. `arquivo` é um `File` (ou só `{ name, type }`).
 */
export function aceita(arquivo, accept) {
    const regras = String(accept ?? '').split(',').map((regra) => regra.trim().toLowerCase()).filter(Boolean);

    if (regras.length === 0) {
        return true;
    }

    const nome = String(arquivo?.name ?? '').toLowerCase();
    const tipo = String(arquivo?.type ?? '').toLowerCase();

    return regras.some((regra) => {
        if (regra.startsWith('.')) {
            return nome.endsWith(regra);
        }

        if (regra === '*' || regra === '*/*') {
            return true;
        }

        // `image/*` → começa com `image/`. O tipo vazio (o navegador não reconheceu) não entra.
        if (regra.endsWith('/*')) {
            return tipo.startsWith(regra.slice(0, -1));
        }

        return tipo === regra;
    });
}

/** O que foi escolhido, em uma linha: "nota.xml (12 KB)", "3 arquivos (1,2 MB)"; nada → "". */
export function resumoDosArquivos(lista) {
    const arquivos = Array.from(lista ?? []);

    if (arquivos.length === 0) {
        return '';
    }

    const total = arquivos.reduce((soma, arquivo) => soma + (Number(arquivo?.size) || 0), 0);
    const quem = arquivos.length === 1 ? arquivos[0].name : `${arquivos.length} arquivos`;

    return `${quem} (${tamanhoLegivel(total)})`;
}

/**
 * O que impede a escolha: a mensagem do primeiro arquivo que não
 * passa, ou null quando todos passam.
 *
 * `max` é o tamanho máximo de cada arquivo, em MB (número ou o texto do
 * `data-*`). Com um arquivo, a mensagem é a do campo ("O arquivo passa
 * de 10 MB."); com vários, ela diz qual deles.
 */
export function conferirArquivos(lista, { accept = null, max = null } = {}) {
    const arquivos = Array.from(lista ?? []);
    const varios = arquivos.length > 1;
    const limite = megabytes(max);

    for (const arquivo of arquivos) {
        if (! aceita(arquivo, accept)) {
            return varios ? `Tipo de arquivo não aceito: ${arquivo.name}.` : 'Tipo de arquivo não aceito.';
        }

        if (limite !== null && Number(arquivo?.size) > limite * 1024 * 1024) {
            const mb = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(limite);

            return varios ? `O arquivo ${arquivo.name} passa de ${mb} MB.` : `O arquivo passa de ${mb} MB.`;
        }
    }

    return null;
}

/** O que identifica um arquivo escolhido: o nome, o tamanho e a data (a mesma foto escolhida duas vezes tem os três iguais). */
export function chaveDoArquivo(arquivo) {
    return `${arquivo?.name ?? ''}:${Number(arquivo?.size) || 0}:${Number(arquivo?.lastModified) || 0}`;
}

/**
 * A escolha acumulada: os `atuais` e depois os `novos`, sem repetir
 * (pela `chaveDoArquivo`). `entraram` são os novos que de fato entraram.
 */
export function juntarArquivos(atuais, novos) {
    const lista = Array.from(atuais ?? []);
    const vistas = new Set(lista.map(chaveDoArquivo));
    const entraram = [];

    for (const arquivo of Array.from(novos ?? [])) {
        const chave = chaveDoArquivo(arquivo);

        if (! vistas.has(chave)) {
            vistas.add(chave);
            lista.push(arquivo);
            entraram.push(arquivo);
        }
    }

    return { lista, entraram };
}

const EXTENSOES_DE_IMAGEM = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg'];

/** Se o `accept` só deixa entrar imagens (`image/...` ou extensão de imagem). Vazio não é. */
export function soImagens(accept) {
    const regras = String(accept ?? '').split(',').map((regra) => regra.trim().toLowerCase()).filter(Boolean);

    return regras.length > 0 && regras.every((regra) => regra.startsWith('image/') || EXTENSOES_DE_IMAGEM.includes(regra));
}

/** O que impede a quantidade: "Até 5 imagens.", "Até 1 arquivo."; null quando cabe ou não há limite. */
export function conferirQuantidade(total, limite, imagens) {
    const maximo = Number(limite);

    if (limite === null || limite === undefined || String(limite).trim() === '' || ! Number.isFinite(maximo) || maximo <= 0) {
        return null;
    }

    if (total <= maximo) {
        return null;
    }

    const nome = imagens ? (maximo === 1 ? 'imagem' : 'imagens') : (maximo === 1 ? 'arquivo' : 'arquivos');

    return `Até ${maximo} ${nome}.`;
}

/** O que cada quadro montado sabe fazer de fora (o `limparArquivos`). */
const montados = new WeakMap();

/**
 * A lista que vai para o nativo: só o `DataTransfer` monta uma `FileList`.
 * Sem ele (navegador antigo), null — e a escolha não acumula.
 */
function listaDeArquivos(arquivos) {
    if (typeof DataTransfer !== 'function') {
        return null;
    }

    const transferencia = new DataTransfer();
    arquivos.forEach((arquivo) => transferencia.items.add(arquivo));

    return transferencia.files;
}

const ehImagem = (arquivo) => String(arquivo?.type ?? '').startsWith('image/');

function montar(envelope, { reduzir }) {
    const caixa = envelope.querySelector('[data-arquivo-nativo-caixa]');
    const nativo = envelope.querySelector('[data-arquivo-nativo]');
    const area = envelope.querySelector('[data-arquivo-area]');

    // Marcação que não é a do Blade (escrita à mão, de outra versão): fica o nativo, sem quebrar a tela.
    if (envelope.dataset.arquivoLigado || ! caixa || ! nativo || ! area) {
        return;
    }

    envelope.dataset.arquivoLigado = '1';
    const convite = envelope.querySelector('[data-arquivo-convite]');
    const escolhido = envelope.querySelector('[data-arquivo-escolhido]');
    const nome = envelope.querySelector('[data-arquivo-nome]');
    const preparando = envelope.querySelector('[data-arquivo-preparando]');
    const remover = envelope.querySelector('[data-arquivo-remover]');
    const lista = envelope.querySelector('[data-arquivo-lista]');
    const grade = envelope.querySelector('[data-arquivo-grade]');
    const linhas = envelope.querySelector('[data-arquivo-linhas]');
    const moldeImagem = envelope.querySelector('template[data-arquivo-molde-imagem]');
    const moldeLinha = envelope.querySelector('template[data-arquivo-molde-linha]');

    const varios = envelope.dataset.arquivoVarios !== undefined;
    const accept = nativo.getAttribute('accept');
    const imagens = soImagens(accept);
    // O lado maior da redução, em pixels; sem ele (ou inválido), nada é reduzido.
    const lado = Number(envelope.dataset.arquivoReduzir) > 0 ? Number(envelope.dataset.arquivoReduzir) : null;

    caixa.classList.add('sr-only');
    area.hidden = false;

    // O navegador pode devolver a escolha ao voltar para a página (o "voltar" do Firefox).
    let escolhidos = Array.from(nativo.files ?? []);

    // A prévia de cada imagem da lista, pela chave do arquivo; solta quando ele sai.
    const previas = new Map();

    const previaDe = (arquivo) => {
        const chave = chaveDoArquivo(arquivo);

        if (! previas.has(chave)) {
            previas.set(chave, URL.createObjectURL(arquivo));
        }

        return previas.get(chave);
    };

    const soltarPrevias = () => {
        const ficam = new Set(escolhidos.map(chaveDoArquivo));

        previas.forEach((url, chave) => {
            if (! ficam.has(chave)) {
                URL.revokeObjectURL(url);
                previas.delete(chave);
            }
        });
    };

    /** Põe a lista no nativo. Sem `DataTransfer`, só sabe esvaziar. */
    const gravar = (arquivos) => {
        const nova = listaDeArquivos(arquivos);

        if (nova) {
            nativo.files = nova;
        } else if (arquivos.length === 0) {
            nativo.value = '';
        }
    };

    const avisar = (novos) => {
        nativo.dispatchEvent(new CustomEvent('ui:arquivos', {
            bubbles: true,
            detail: { arquivos: [...escolhidos], novos: [...novos] },
        }));
    };

    let desenhar = () => {};

    const removerItem = (arquivo) => {
        if (nativo.disabled) {
            return;
        }

        const chave = chaveDoArquivo(arquivo);

        escolhidos = escolhidos.filter((item) => chaveDoArquivo(item) !== chave);
        gravar(escolhidos);
        limparErroDoCampo(nativo);
        desenhar();
        avisar([]);
    };

    const desenharLista = () => {
        const todasImagens = escolhidos.every(ehImagem);
        const destino = todasImagens ? grade : linhas;

        lista.hidden = escolhidos.length === 0;
        grade.hidden = ! todasImagens;
        linhas.hidden = todasImagens;
        grade.replaceChildren();
        linhas.replaceChildren();

        escolhidos.forEach((arquivo) => {
            const item = (todasImagens ? moldeImagem : moldeLinha).content.firstElementChild.cloneNode(true);
            const botao = item.querySelector('[data-arquivo-item-remover]');

            if (todasImagens) {
                const imagem = item.querySelector('[data-arquivo-item-imagem]');
                imagem.src = previaDe(arquivo);
                imagem.alt = arquivo.name;
            } else {
                const texto = item.querySelector('[data-arquivo-item-nome]');
                texto.textContent = `${arquivo.name} · ${tamanhoLegivel(arquivo.size)}`;
                texto.title = arquivo.name;
            }

            item.title = arquivo.name;
            botao.setAttribute('aria-label', `Remover ${arquivo.name}`);
            botao.addEventListener('click', () => removerItem(arquivo));

            destino.append(item);
        });
    };

    desenhar = () => {
        soltarPrevias();

        if (varios) {
            desenharLista();

            return;
        }

        const arquivo = escolhidos[0] ?? null;

        convite.hidden = arquivo !== null;
        escolhido.hidden = arquivo === null;

        if (remover) {
            remover.hidden = arquivo === null;
        }

        nome.textContent = arquivo ? `${arquivo.name} · ${tamanhoLegivel(arquivo.size)}` : '';
        nome.title = arquivo ? arquivo.name : '';
    };

    const recusar = (anteriores, problema) => {
        mostrarErroNoCampo(nativo, problema);

        // A escolha recusada não fica: o nativo volta ao que tinha (sem `DataTransfer`, esvazia).
        if (listaDeArquivos(anteriores)) {
            escolhidos = anteriores;
            gravar(anteriores);
        } else {
            escolhidos = [];
            nativo.value = '';
        }

        desenhar();
    };

    /** Os arquivos conferidos (e reduzidos) entram na escolha: o caminho da janela e o do soltar. */
    const aceitar = (prontos, anteriores) => {
        const problema = conferirArquivos(prontos, { accept, max: envelope.dataset.arquivoMax });

        if (problema) {
            recusar(anteriores, problema);
            avisar([]);

            return;
        }

        const { lista: juntos, entraram } = varios
            ? juntarArquivos(anteriores, prontos)
            : { lista: prontos.slice(0, 1), entraram: prontos.slice(0, 1) };
        const demais = conferirQuantidade(juntos.length, envelope.dataset.arquivoLimite, imagens);

        if (demais) {
            recusar(anteriores, demais);
            avisar([]);

            return;
        }

        limparErroDoCampo(nativo);

        // Sem `DataTransfer`, o nativo fica com o que o navegador pôs nele: a escolha de agora, sem acumular.
        escolhidos = listaDeArquivos(juntos) ? juntos : Array.from(nativo.files ?? []);
        gravar(escolhidos);
        desenhar();
        avisar(entraram);
    };

    // Com redução, uma escolha por vez: a segunda espera a primeira terminar, e acumula sobre ela.
    let fila = Promise.resolve();
    let pendentes = 0;

    const receber = (novos) => {
        const recebidos = varios ? novos : novos.slice(0, 1);

        // Nada escolhido (a janela cancelada): fica o que estava.
        if (recebidos.length === 0) {
            gravar(escolhidos);

            return;
        }

        if (! lado) {
            aceitar(recebidos, escolhidos);

            return;
        }

        const fazer = async () => {
            const anteriores = escolhidos;

            try {
                aceitar(await reduzir(recebidos, { lado, accept, max: envelope.dataset.arquivoMax }), anteriores);
            } finally {
                pendentes -= 1;
                preparando.hidden = pendentes === 0;
            }
        };

        pendentes += 1;
        preparando.hidden = false;

        // A fila vazia começa já (o "Preparando…" e a redução na hora); senão, depois da anterior.
        const trabalho = pendentes === 1 ? fazer() : fila.then(fazer);

        fila = trabalho.catch(() => {});

        // Enquanto reduz, o Salvar espera (ocupados.js).
        marcarOcupado(nativo.form, fila);
    };

    nativo.addEventListener('change', () => receber(Array.from(nativo.files ?? [])));

    // Sem `DataTransfer` não há como pôr no nativo o arquivo solto: o quadro só abre a janela.
    if (typeof DataTransfer === 'function') {
        ligarArrastar(area, {
            aoSoltar: (arquivos) => receber(arquivos),
            desligado: () => nativo.disabled,
        });
    }

    const limpar = () => {
        escolhidos = [];
        gravar([]);
        nativo.value = '';
        limparErroDoCampo(nativo);
        desenhar();
    };

    remover?.addEventListener('click', () => {
        if (nativo.disabled) {
            return;
        }

        limpar();

        // O botão sumiu com o arquivo: o foco vai para o campo, e quem usa o teclado segue de onde estava.
        nativo.focus();

        avisar([]);
    });

    // O `reset` do formulário esvazia o nativo sem `change`: a escolha e a lista acompanham depois que ele acontece.
    nativo.form?.addEventListener('reset', () => {
        setTimeout(limpar);
    });

    montados.set(envelope, { limpar });

    desenhar();
}

/**
 * Esvazia a escolha de um `<x-ui.file>` (`envelope` é o `[data-arquivo]`):
 * o nativo, a lista e o erro, sem disparar `ui:arquivos`. É para quem
 * tomou os arquivos para si (a galeria que sobe na hora). Num quadro não
 * montado, só esvazia o nativo.
 */
export function limparArquivos(envelope) {
    const montado = envelope ? montados.get(envelope) : null;

    if (montado) {
        montado.limpar();

        return;
    }

    const nativo = envelope?.querySelector('[data-arquivo-nativo]');

    if (nativo) {
        nativo.value = '';
    }
}

/**
 * Liga os `<x-ui.file>` dentro de `raiz`. `reduzir` é quem reduz as
 * fotos (`reduzirArquivos`, de reduce.js); os testes passam outro.
 */
export function ligarArquivos(raiz = document, { reduzir = reduzirArquivos } = {}) {
    raiz.querySelectorAll('[data-arquivo]').forEach((envelope) => montar(envelope, { reduzir }));
}
