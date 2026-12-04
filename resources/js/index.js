/*
 * O JavaScript do design system.
 *
 * Sem framework: tudo funciona por atributo `data-*` no HTML, e cada
 * comportamento vive num módulo desta pasta.
 *
 * O projeto que não tem ordem própria a respeitar chama `ligarUi()` no
 * `DOMContentLoaded`. O que precisa intercalar os próprios módulos
 * importa as funções uma a uma, daqui mesmo.
 */
import { ligarMascaras } from './masks.js';
import { ligarCamadas } from './layers.js';
import { ligarAbas } from './tabs.js';
import { ligarSeletores } from './select.js';
import { ligarLinhasClicaveis } from './table-row.js';
import { ligarTema } from './theme.js';
import { ligarDropdowns } from './dropdown.js';
import { ligarOlhoDaSenha } from './password.js';
import { ligarToasts } from './toast.js';
import { ligarDatas } from './date.js';
import { ligarHoras } from './time.js';
import { ligarCores } from './color.js';
import { ligarPeriodos } from './date-range.js';
import { ligarDinheiro } from './money.js';
import { ligarNumeros } from './number.js';
import { ligarPercentuais } from './percent.js';
import { ligarDecimais } from './decimal.js';
import { ligarAfixos } from './affix.js';
import { ligarDicas } from './tooltip.js';
import { ligarCopiar, ligarImprimir } from './copy.js';
import { ligarAlternancias } from './alternancia.js';
import { ligarConfirmacoes } from './confirm.js';
import { ligarMenuLateral } from './nav.js';
import { ligarBarraLateral } from './sidebar.js';
import { ligarBarraSuperior } from './topbar.js';
import { ligarGraficos } from './chart.js';
import { ligarCarregamentos } from './lazy.js';
import { ligarRepetidores } from './repeater.js';
import { ligarArquivos } from './file.js';
import { ligarImagens } from './image.js';
import { ligarFiltros } from './filters.js';
import { ligarPreenchimentos } from './form-fill.js';
import { ligarCondicionais } from './conditional.js';
import { ligarArrastaveis } from './sortable.js';
import { ligarEnvioImplicito } from './implicit-submit.js';
import { ligarNaoSalvo } from './unsaved.js';
import { ligarEnvios } from './submit.js';
import { ligarAlertas } from './alert.js';
import { ligarEsperaDoEnvio } from './ocupados.js';

export { MASCARAS, aplicarMascara, ligarMascaras, valorLimpo, mensagemInvalida, validarCpf, validarCnpj, validarTelefone, validarCep } from './masks.js';
export { mostrarErros, limparErros, mostrarErroNoCampo, limparErroDoCampo, campoDe, nomeHtml, limparErrosDoFormulario, classesSemErro } from './errors.js';
export { requisicaoJson, mensagemDe, xsrfToken, ErroDeRequisicao } from './fetch.js';
export { ligarCamadas, abrirCamada, fecharCamada, fechadasPeloEsc } from './layers.js';
export { ligarAbas } from './tabs.js';
export { ligarSeletores, escolhaDe } from './select.js';
export { ligarLinhasClicaveis } from './table-row.js';
export { ligarTema } from './theme.js';
export { ligarDropdowns, montarMenu } from './dropdown.js';
export { ligarOlhoDaSenha } from './password.js';
export { ligarToasts } from './toast.js';
export { ligarDatas } from './date.js';
export { ligarHoras, deDigitado as horaDigitada, minutosDaColuna, foraDosLimites as horaForaDosLimites } from './time.js';
export { ligarCores, lerCor, hexDe, normalizarCor, rgbParaHsv, hsvParaRgb } from './color.js';
export { ligarPeriodos } from './date-range.js';
export { formatarCentavos, textoDeCentavos, reais, centavosColados, centavosDe, decimalDeCentavos, lerDigitado, textoDaTecla, ligarDinheiro } from './money.js';
export { ajustar, somarPasso, limparDigitado, ligarNumeros } from './number.js';
export { centesimosDe, decimalDePercentual, centesimosColados, lerPercentualDigitado, textoDoPercentual, ligarPercentuais } from './percent.js';
export { ligarDecimais } from './decimal.js';
export { ligarAfixos, anuncioDoAfixo } from './affix.js';
export { desvioDaDica, encaixarDica, ladoDaDica, ligarDicas } from './tooltip.js';
export { ligarCopiar, ligarImprimir } from './copy.js';
export { ligarAlternancias } from './alternancia.js';
export { marcarCarregando, desmarcarCarregando, ligarEnvios } from './submit.js';
export { painelFlutuante } from './floating.js';
export { paraBusca } from './search.js';
export { ligarConfirmacoes, confirmar, confirmacaoPronta } from './confirm.js';
export { ligarNaoSalvo, marcarSalvo, estaSujo, fotografia, mudou, linkAvisa, textoDaPergunta } from './unsaved.js';
export { ligarMenuLateral } from './nav.js';
export { ligarBarraLateral } from './sidebar.js';
export { ligarBarraSuperior, alturaDaBarra } from './topbar.js';
export { ligarGraficos } from './chart.js';
export { ligarCarregamentos, carregarTrecho, resultadoDoCarregamento } from './lazy.js';
export { ligarRepetidores, adicionarLinha, limparLinhas, substituirIndice, proximoIndice, podeRemover, podeAdicionar } from './repeater.js';
export { tamanhoLegivel, aceita, resumoDosArquivos, conferirArquivos, chaveDoArquivo, juntarArquivos, soImagens, conferirQuantidade, ligarArquivos, limparArquivos } from './file.js';
export { contadorDeArrasto, ligarArrastar } from './arrastar.js';
export { marcarOcupado, arquivosProntos, segurarEnvio, ligarEsperaDoEnvio } from './ocupados.js';
export { ligarImagens, definirImagemGravada } from './image.js';
export { QUALIDADE, megabytes, desenharReduzida, ehImagemReduzivel, medidaReduzida, aceitaWebp, tipoDeSaida, nomeComTipo, reduzirImagem, reduzirArquivos } from './reduce.js';
export { ligarFiltros, camposForaDaUrl, enviaAoMudar } from './filters.js';
export { ligarPreenchimentos, preencherFormulario, escreverNoCampo, textoDoValor, temValor, voltarAoInicio } from './form-fill.js';
export { ligarCondicionais, interpretarCondicao, interpretarCondicoes, condicaoVale, condicoesValem, valorDaChave } from './conditional.js';
export { ligarArrastaveis, indiceAoSoltar, reordenar, passoPelaTecla, ladoDoAlvo, ordemDe } from './sortable.js';
export { ligarEnvioImplicito, enterEnviaImplicito } from './implicit-submit.js';
export { ligarAlertas, dispensarAlerta } from './alert.js';

/**
 * Liga tudo, na ordem certa.
 *
 * `antesDosEnvios` é onde o projeto liga os próprios módulos: quem
 * segura um envio para perguntar antes (uma confirmação, por exemplo)
 * já tem de estar escutando quando `ligarEnvios` entra, e por isso ele
 * é sempre o último.
 */
export function ligarUi(antesDosEnvios = () => {}) {
    // O Salvar que espera a foto ser reduzida: na captura do `document`, antes de todo ouvinte de `submit`.
    ligarEsperaDoEnvio();
    ligarMascaras();
    ligarCamadas();
    ligarTema();
    ligarAbas();
    ligarSeletores();
    ligarLinhasClicaveis();
    ligarDropdowns();
    ligarOlhoDaSenha();
    ligarToasts();
    // O X do `x-ui.alert dismissible` (`ui:alerta-dispensado`).
    ligarAlertas();
    ligarCopiar();
    ligarImprimir();
    ligarAlternancias();
    ligarDatas();
    ligarHoras();
    ligarCores();
    ligarDinheiro();
    ligarNumeros();
    ligarPercentuais();
    ligarDecimais();
    // O símbolo clicável do money e do percent (`ui:afixo`).
    ligarAfixos();
    ligarDicas();
    ligarPeriodos();
    ligarConfirmacoes();
    ligarMenuLateral();
    ligarBarraLateral();
    // A altura da barra de cima, que muda com a barra secundária (1.18.1).
    ligarBarraSuperior();
    ligarGraficos();
    // Os trechos que chegam depois (`data-carregar`): depois dos gráficos e das dicas da página, que já estão nela.
    ligarCarregamentos();
    ligarRepetidores();
    ligarArquivos();
    ligarImagens();
    ligarFiltros();
    ligarPreenchimentos();
    ligarCondicionais();
    ligarArrastaveis();
    // O Enter que não envia (`data-sem-envio-implicito`): só barra o padrão, e o evento segue para a tela.
    ligarEnvioImplicito();

    antesDosEnvios();

    // Depois de quem segura o envio para perguntar (data-confirmar, os módulos do projeto); antes do ligarEnvios.
    ligarNaoSalvo();

    ligarEnvios();
}
