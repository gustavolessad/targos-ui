@props([
    'name',
    'label' => null,
    /** A dica, dentro do quadro, embaixo do convite. */
    'hint' => null,
    /** A explicação do campo, num ícone ao lado do rótulo (ver `x-ui.input`). */
    'info' => null,
    /*
     * Sem imagem, o formulário não passa: o rótulo ganha o `*` e o
     * nativo, o `required` — mas só enquanto não há imagem nenhuma. Com
     * a gravada à vista, salvar sem trocar é válido.
     */
    'required' => false,
    /** A imagem gravada (URL), mostrada no quadro até ser trocada ou removida. */
    'src' => null,
    /** A altura do quadro: `sm` (96px), `md` (128px) ou `lg` (160px). A largura é a do contêiner. */
    'size' => 'md',
    /** Os tipos aceitos, como no `accept` do HTML (ver `x-ui.file`). */
    'accept' => 'image/jpeg,image/png,image/webp',
    /** O tamanho máximo, em MB; `:max="false"` tira o limite (ver `x-ui.file`). */
    'max' => 10,
    /*
     * Reduzir a foto no navegador antes de enviar: o lado maior, em
     * pixels (`:reduce="1200"`). Ver resources/js/reduce.js.
     */
    'reduce' => null,
    /*
     * O botão de remover, no canto do quadro, que aparece quando há
     * imagem — gravada ou escolhida agora. Tirar a gravada é o
     * `{name}_remove` (abaixo).
     */
    'removable' => true,
    /** O `id` do campo. Sem ele, sai do nome (`items[0][photo]` → `items-0-photo`). */
    'id' => null,
    /*
     * O convite sem imagem: um ícone do Lucide pelo nome
     * (`empty="building-2"`) ou um texto curto (`empty="Sem logo"`), que
     * troca a linha "Arraste a imagem ou clique para escolher". Padrão:
     * o ícone `image-plus`.
     */
    'empty' => null,
])

@php
    /*
     * Uma imagem, com a prévia: o logo da marca, o banner do catálogo.
     *
     * O `<input type="file">` nativo é o campo do formulário. O JS
     * (resources/js/image.js) o esconde (sr-only), e o quadro tracejado —
     * o `<label for>` dele — é a prévia e a escolha ao mesmo tempo: sem
     * imagem, o convite; com imagem, ela. Clicar escolhe ou troca, soltar
     * um arquivo também. A escolha aparece no quadro na hora, sem ir ao
     * servidor. Sem JS, o quadro mostra a gravada e abre a escolha pelo
     * rótulo, o nativo aparece embaixo, e não há como removê-la.
     *
     * **Tirar a imagem gravada.** Não mandar arquivo não diz nada — é o
     * que acontece em todo salvar que não mexe na imagem. Quem diz é o
     * escondido `{name}_remove`: o remover, com imagem gravada, o põe em
     * 1; escolher um arquivo o volta a 0. No servidor:
     *
     *     if ($request->boolean('logo_remove')) { ... apaga ... }
     *
     * Com colchete, o sufixo entra no último: `items[0][photo]` →
     * `items[0][photo_remove]` (lido por `items.0.photo_remove`).
     */
    // `items[0][photo]` no HTML é `items.0.photo` para old() e para os erros.
    $chave = \Targos\Ui\FieldName::key($name);
    $id ??= \Targos\Ui\FieldName::id($name);

    $nomeDoRemover = str_ends_with($name, ']') ? substr($name, 0, -1).'_remove]' : $name.'_remove';

    /*
     * Depois de um erro de validação, quem tinha pedido para remover
     * volta com a imagem fora do quadro: o pedido de tirar segue de pé.
     * (O arquivo escolhido, esse, não volta: nenhum navegador deixa
     * preencher um campo de arquivo.)
     */
    $removida = $removable && $src && (string) old(\Targos\Ui\FieldName::key($nomeDoRemover), '0') === '1';
    $temImagem = $src && ! $removida;

    $temErro = $errors->has($chave);

    $maximo = $max === false || ! is_numeric($max) || (float) $max <= 0 ? null : (float) $max;
    $reduzir = is_numeric($reduce) && (int) $reduce > 0 ? (int) $reduce : null;

    $altura = ['sm' => 'h-24', 'md' => 'h-32', 'lg' => 'h-40'][$size] ?? 'h-32';

    // O `empty`: um ícone pelo nome, ou um texto no lugar da linha do convite.
    $emptyEhIcone = $empty !== null && \Targos\Ui\Icons::exists($empty);
    $icone = $emptyEhIcone ? $empty : 'image-plus';
    $convite = $empty !== null && ! $emptyEhIcone ? $empty : 'Arraste a imagem ou clique para escolher';

    /*
     * O escondido segue o nativo no que decide o envio: desligado não
     * vai, e `form` o leva para o mesmo formulário.
     */
    $desligado = (bool) $attributes->get('disabled', false);
    $formDoCampo = $attributes->get('form');
@endphp

<div class="group"
     data-imagem
     @if ($maximo !== null) data-imagem-max="{{ $maximo }}" @endif
     @if ($reduzir !== null) data-imagem-reduzir="{{ $reduzir }}" @endif
     @if ($src) data-imagem-gravada="{{ $src }}" @endif
     @if ($required) data-imagem-obrigatoria @endif>
    @if ($label)
        <x-ui.field-label :label="$label" :for="$id" :required="$required" :info="$info" class="mb-1.5" />
    @endif

    <div class="relative">
        {{--
            A caixa é o que o JS esconde (sr-only), como no `x-ui.money`,
            e o `peer` do quadro: ele acende com o foco do teclado no
            nativo e apaga com ele desligado.
        --}}
        <div class="peer min-w-0" data-imagem-nativo-caixa>
            <input type="file"
                   id="{{ $id }}"
                   name="{{ $name }}"
                   @if ($accept) accept="{{ $accept }}" @endif
                   @required($required && ! $temImagem)
                   data-imagem-nativo
                   {{ $attributes->class([
                       'mb-2 block w-full text-sm text-neutral-700 dark:text-neutral-300',
                       'file:me-3 file:cursor-pointer file:rounded-lg file:border file:border-solid file:px-3 file:py-1.5',
                       'file:border-neutral-300 file:bg-white file:text-sm file:font-medium file:text-neutral-900',
                       'dark:file:border-neutral-700 dark:file:bg-neutral-900 dark:file:text-white',
                       'disabled:cursor-not-allowed disabled:opacity-60',
                   ]) }}>
        </div>

        {{-- O quadro é a prévia e a escolha: clicar abre a janela (é o rótulo do nativo); soltar uma imagem também troca. --}}
        <label for="{{ $id }}"
               data-imagem-area
               @class([
                   'relative flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition',
                   'hover:border-neutral-400 hover:bg-neutral-50 dark:hover:border-neutral-600 dark:hover:bg-neutral-900',
                   '[&[data-arrastando]]:border-primary-500 [&[data-arrastando]]:bg-primary-50 dark:[&[data-arrastando]]:bg-primary-950/30',
                   'peer-has-focus-visible:ring-4 peer-has-focus-visible:ring-neutral-400/30',
                   'peer-has-disabled:cursor-not-allowed peer-has-disabled:opacity-60 peer-has-disabled:hover:bg-transparent',
                   'border-neutral-300 dark:border-neutral-700' => ! $temErro,
                   'border-danger-400 dark:border-danger-500' => $temErro,
                   $altura,
               ])>
            <div data-imagem-previa class="absolute inset-0 flex items-center justify-center p-2">
                <img @if ($src) src="{{ $src }}" @endif
                     alt="{{ $label }}"
                     @if (! $temImagem) hidden @endif
                     class="max-h-full max-w-full object-contain">
            </div>

            <div data-imagem-vazio
                 @if ($temImagem) hidden @endif
                 class="relative flex flex-col items-center gap-2 px-6 text-center">
                <x-ui.icon :name="$icone" class="size-6 text-neutral-400" />

                <span class="text-sm font-medium text-neutral-700 dark:text-neutral-300">{{ $convite }}</span>

                @if ($hint)
                    <span data-imagem-dica class="text-xs text-neutral-500 dark:text-neutral-400">{{ $hint }}</span>
                @endif
            </div>

            {{-- Enquanto a foto é reduzida: o quadro fica apagado e nada mais é clicável. --}}
            <div data-imagem-preparando hidden
                 class="absolute inset-0 flex items-center justify-center gap-2 bg-white/70 text-sm font-medium text-neutral-700 dark:bg-neutral-950/70 dark:text-neutral-200">
                <span class="size-5 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600"></span>
                Preparando…
            </div>
        </label>

        @if ($removable)
            {{--
                Fora do rótulo: um botão dentro dele abriria também a
                escolha. Com mouse, aparece ao passar sobre o campo ou no
                foco do teclado; no toque, fica sempre à vista.
            --}}
            <button type="button" data-imagem-remover hidden aria-label="Remover imagem" @disabled($desligado)
                    class="absolute end-2 top-2 flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow transition
                           hover:bg-white hover:text-danger-600 focus-visible:ring-4 focus-visible:ring-neutral-400/30 focus-visible:outline-none
                           disabled:pointer-events-none
                           dark:bg-neutral-900/90 dark:text-neutral-200 dark:hover:bg-neutral-900 dark:hover:text-danger-400
                           [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                <x-ui.icon name="trash-2" class="size-4" />
            </button>
        @endif
    </div>

    {{-- O JS escreve o nome e o tamanho do que foi escolhido: "logo.png · 120 KB". --}}
    <p data-imagem-nome hidden class="mt-1.5 max-w-full truncate text-xs text-neutral-500 dark:text-neutral-400"></p>

    @if ($removable)
        <input type="hidden"
               name="{{ $nomeDoRemover }}"
               value="{{ $removida ? '1' : '0' }}"
               data-imagem-remover-flag
               @disabled($desligado)
               @if ($formDoCampo) form="{{ $formDoCampo }}" @endif>
    @endif

    @if ($temErro)
        <p class="mt-1.5 text-sm text-danger-600 dark:text-danger-400" data-erro-servidor>{{ $errors->first($chave) }}</p>
    @endif
</div>
