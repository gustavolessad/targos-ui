/*
 * Arrastar e soltar arquivos num quadro dos campos de envio
 * (<x-ui.file>, <x-ui.image>).
 *
 * O quadro acende (`data-arrastando`) enquanto há arquivo sobre ele. O
 * `dragleave` dispara também ao passar de um filho para outro, por isso
 * a contagem: o quadro só apaga quando o arquivo sai de todos.
 *
 * O `preventDefault` é só no quadro: soltar fora dele segue o que a
 * página fizer, e a página não é mexida.
 */

/** A contagem de entradas e saídas: `entrou` é true na primeira; `saiu`, quando volta a zero. */
export function contadorDeArrasto() {
    let dentro = 0;

    return {
        entrou() {
            dentro += 1;

            return dentro === 1;
        },
        saiu() {
            if (dentro === 0) {
                return false;
            }

            dentro -= 1;

            return dentro === 0;
        },
        zerar() {
            dentro = 0;
        },
    };
}

/** Se o arrasto traz arquivos (e não um texto ou um link da página). */
function trazArquivos(evento) {
    return Array.from(evento.dataTransfer?.types ?? []).includes('Files');
}

/**
 * Liga o quadro: `aoSoltar(arquivos)` recebe os soltos; `desligado()`
 * diz, na hora, se o campo está desligado (aí nada acende nem entra).
 */
export function ligarArrastar(area, { aoSoltar, desligado = () => false }) {
    const contador = contadorDeArrasto();

    const apagar = () => {
        contador.zerar();
        area.removeAttribute('data-arrastando');
    };

    /*
     * Desligado, o quadro segue tomando o arrasto para si, com o cursor de
     * "não pode": largado sem dono, o arquivo seria aberto na aba — e a
     * galeria cheia que ainda sobe fotos perderia os envios.
     */
    const tomar = (evento) => {
        evento.preventDefault();

        if (evento.dataTransfer) {
            evento.dataTransfer.dropEffect = desligado() ? 'none' : 'copy';
        }
    };

    area.addEventListener('dragenter', (evento) => {
        if (! trazArquivos(evento)) {
            return;
        }

        tomar(evento);

        if (contador.entrou() && ! desligado()) {
            area.setAttribute('data-arrastando', '');
        }
    });

    area.addEventListener('dragover', (evento) => {
        if (! trazArquivos(evento)) {
            return;
        }

        // Sem o `preventDefault`, o navegador não deixa soltar aqui (e, soltando, abriria o arquivo).
        tomar(evento);
    });

    area.addEventListener('dragleave', () => {
        if (contador.saiu()) {
            area.removeAttribute('data-arrastando');
        }
    });

    area.addEventListener('drop', (evento) => {
        if (! trazArquivos(evento)) {
            return;
        }

        // Soltar no quadro nunca abre o arquivo na aba, nem desligado.
        evento.preventDefault();
        apagar();

        if (desligado()) {
            return;
        }

        const arquivos = Array.from(evento.dataTransfer?.files ?? []);

        if (arquivos.length > 0) {
            aoSoltar(arquivos);
        }
    });
}
