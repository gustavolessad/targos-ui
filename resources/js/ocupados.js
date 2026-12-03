/*
 * O Salvar que espera os arquivos.
 *
 * O campo de envio que reduz a foto (o `reduce` do <x-ui.file> e do
 * <x-ui.image>) leva um instante entre a escolha e o arquivo pronto. Um
 * Salvar nesse instante mandaria a foto original — ou nenhuma. Por isso
 * o campo marca o formulário como ocupado enquanto trabalha
 * (`marcarOcupado`), e o envio de um formulário ocupado é segurado e
 * refeito quando o trabalho termina (`segurarEnvio`).
 *
 * O ouvinte fica no `document`, na **captura**: roda antes de todo
 * ouvinte de `submit` da tela (os do pacote e os que mandam por `fetch`)
 * e os impede de rodar com o original. O reenvio é um `requestSubmit`
 * com o mesmo botão: aí todos rodam, uma vez, com os arquivos prontos.
 *
 * Quem envia sem evento de `submit` espera por `arquivosProntos(form)`.
 */

/** O trabalho em andamento de cada formulário. */
const trabalhos = new WeakMap();

/** O envio segurado de cada formulário, esperando o trabalho: o botão que o pediu. */
const reenvios = new WeakMap();

/**
 * Registra `trabalho` (uma promessa) no `formulario` até ele terminar,
 * bem ou mal. Devolve o próprio trabalho. Sem formulário, só o devolve.
 */
export function marcarOcupado(formulario, trabalho) {
    if (! formulario) {
        return trabalho;
    }

    let doFormulario = trabalhos.get(formulario);

    if (! doFormulario) {
        doFormulario = new Set();
        trabalhos.set(formulario, doFormulario);
    }

    const tirar = () => doFormulario.delete(trabalho);

    doFormulario.add(trabalho);
    trabalho.then(tirar, tirar);

    return trabalho;
}

function ocupado(formulario) {
    return (trabalhos.get(formulario)?.size ?? 0) > 0;
}

/** Resolve quando o `formulario` não tem trabalho — inclusive o que entrar enquanto espera. */
export async function arquivosProntos(formulario) {
    while (formulario && ocupado(formulario)) {
        await Promise.allSettled([...trabalhos.get(formulario)]);
    }
}

/** O ouvinte do `submit`: segura o envio do formulário ocupado e o refaz quando ele fica livre. */
export function segurarEnvio(evento) {
    const formulario = evento.target;

    if (! ocupado(formulario)) {
        return;
    }

    evento.preventDefault();
    evento.stopImmediatePropagation();

    // Um reenvio por formulário: o segundo clique durante a espera só troca o botão (o último vale).
    const jaEsperando = reenvios.has(formulario);

    reenvios.set(formulario, evento.submitter ?? null);

    if (jaEsperando) {
        return;
    }

    arquivosProntos(formulario).then(() => {
        const botao = reenvios.get(formulario);

        reenvios.delete(formulario);

        // O botão que saiu do formulário (a tela foi trocada) não pode ir: o `requestSubmit` o recusaria.
        formulario.requestSubmit(botao && botao.form === formulario ? botao : undefined);
    });
}

let ligado = false;

/** Liga a espera, uma vez só. */
export function ligarEsperaDoEnvio(raiz = document) {
    if (ligado) {
        return;
    }

    ligado = true;
    raiz.addEventListener('submit', segurarEnvio, true);
}
