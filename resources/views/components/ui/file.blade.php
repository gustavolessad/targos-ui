@props([
    'name',
    'label' => null,
    /** A dica, dentro do quadro, embaixo da linha principal. */
    'hint' => null,
    /** A explicação do campo, num ícone ao lado do rótulo (ver `x-ui.input`). */
    'info' => null,
    'required' => false,
    /*
     * Os tipos aceitos, como no `accept` do HTML: extensões (`.xml`),
     * tipos (`text/xml`) e famílias (`image/*`), separados por vírgula.
     *
     * O navegador só filtra a janela de escolha — quem escolhe "Todos os
     * arquivos" (ou arrasta) passa por cima. O JS confere de novo, e o
     * servidor confere de verdade (`mimes:xml`).
     */
    'accept' => null,
    /*
     * Vários arquivos de uma vez: o nome vira lista (`files[]`). A
     * escolha acumula — escolher de novo, ou arrastar mais, acrescenta —
     * e o que foi escolhido aparece acima do quadro, cada um com o seu X.
     */
    'multiple' => false,
    /*
     * O tamanho máximo de cada arquivo, em MB (como o Laravel conta:
     * 10 MB é `max:10240`). O JS recusa o que passa disso antes de
     * enviar; `:max="false"` tira o limite.
     *
     * "Sem limite" é `false`, e não `null`: um atributo `null` é o mesmo
     * que não passado, e cairia no padrão (ver `x-ui.money`).
     */
    'max' => 10,
    /** Quantos arquivos, no máximo, com `multiple` (o JS recusa o que passa). Sem ele, sem limite. */
    'limit' => null,
    /*
     * Reduzir a foto no navegador antes de enviar: o lado maior, em
     * pixels (`:reduce="1600"`). Só JPEG, PNG e WebP; o resto passa como
     * veio. Ver resources/js/reduce.js.
     */
    'reduce' => null,
    /*
     * A linha principal do quadro. Padrão: "Arraste o arquivo ou clique
     * para escolher" — "os arquivos" com `multiple`, "a imagem"/"as
     * imagens" quando o `accept` só aceita imagens.
     */
    'text' => null,
    /*
     * O `id` do campo. Sem ele, sai do nome (`files[]` → `files`,
     * `items[0][xml]` → `items-0-xml`).
     */
    'id' => null,
    /** A altura do quadro: `sm` (uma linha, para ficar ao lado de um botão), `md` ou `lg`. */
    'size' => 'md',
])

@php
    /*
     * Um arquivo, ou vários: o XML da nota, as fotos do produto.
     *
     * O `<input type="file">` nativo é o campo do formulário: leva o
     * `name`, o `accept`, o `required` e os atributos soltos. O JS
     * (resources/js/file.js) o esconde (sr-only, para a validação do
     * navegador ainda apontar para ele, e para o Tab) e mostra no lugar o
     * quadro tracejado — o `<label for>` do nativo, que abre a janela de
     * escolha sem script —, em que também se solta o arquivo arrastado.
     * Sem JS, o nativo aparece sozinho, com o desenho de cada navegador.
     *
     * Ao escolher, o JS reduz a foto (`reduce`), recusa o que passa do
     * `max`, do `limit` ou não está no `accept`, com o erro embaixo do
     * campo, e devolve ao nativo a escolha de antes. É aviso antes do
     * envio, não validação: o servidor confere de novo.
     */
    // `files[]` no HTML é `files` para os erros; os de cada arquivo chegam como `files.0`, `files.1`…
    $chave = \Targos\Ui\FieldName::key($name);
    $id ??= \Targos\Ui\FieldName::id($name);

    $erro = $errors->first($chave);

    // Na lista, o erro de um arquivo (`files.2`: "deve ser uma imagem") aparece no campo.
    if ($erro === '' && $multiple) {
        $erro = $errors->first($chave.'.*');
    }

    $temErro = $erro !== '';

    $positivo = fn (mixed $valor): ?int => is_numeric($valor) && (int) $valor > 0 ? (int) $valor : null;

    $maximo = $max === false || ! is_numeric($max) || (float) $max <= 0 ? null : (float) $max;
    $limite = $multiple ? $positivo($limit) : null;
    $reduzir = $positivo($reduce);

    // Só imagens: todo item do `accept` é `image/...` ou extensão de imagem (a mesma conta do `soImagens` do file.js).
    $regras = array_values(array_filter(array_map(fn (string $regra): string => strtolower(trim($regra)), explode(',', (string) $accept))));
    $soImagens = $regras !== [] && collect($regras)->every(
        fn (string $regra): bool => str_starts_with($regra, 'image/') || in_array($regra, ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif', '.svg'], true),
    );

    $texto = $text ?? match (true) {
        $soImagens && $multiple => 'Arraste as imagens ou clique para escolher',
        $soImagens => 'Arraste a imagem ou clique para escolher',
        $multiple => 'Arraste os arquivos ou clique para escolher',
        default => 'Arraste o arquivo ou clique para escolher',
    };

    $icone = $soImagens ? 'image-plus' : 'upload';

    $linha = $size === 'sm';
    $altura = ['sm' => 'py-3', 'md' => 'py-6', 'lg' => 'py-8'][$size] ?? 'py-6';
@endphp

<div class="group"
     data-arquivo
     @if ($maximo !== null) data-arquivo-max="{{ $maximo }}" @endif
     @if ($limite !== null) data-arquivo-limite="{{ $limite }}" @endif
     @if ($reduzir !== null) data-arquivo-reduzir="{{ $reduzir }}" @endif
     @if ($multiple) data-arquivo-varios @endif>
    @if ($label)
        <x-ui.field-label :label="$label" :for="$id" :required="$required" :info="$info" class="mb-1.5" />
    @endif

    @if ($multiple)
        {{--
            O que foi escolhido, acima do quadro (o lugar de acrescentar é
            o fim da fila): em miniaturas quando todos são imagens, em
            linhas quando não. O JS as monta pelos moldes.
        --}}
        <div data-arquivo-lista hidden class="mb-3">
            <div data-arquivo-grade class="grid grid-cols-3 gap-3 sm:grid-cols-5"></div>
            <div data-arquivo-linhas class="space-y-2"></div>
        </div>

        <template data-arquivo-molde-imagem>
            <div data-arquivo-item
                 class="relative aspect-square overflow-hidden rounded-xl border border-neutral-300 bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900">
                <img data-arquivo-item-imagem alt="" class="size-full object-cover">

                <button type="button" data-arquivo-item-remover
                        class="absolute end-1.5 top-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow transition hover:bg-white hover:text-danger-600 focus-visible:ring-4 focus-visible:ring-neutral-400/30 focus-visible:outline-none dark:bg-neutral-900/90 dark:text-neutral-200 dark:hover:bg-neutral-900 dark:hover:text-danger-400">
                    <x-ui.icon name="x" class="size-4" />
                </button>
            </div>
        </template>

        <template data-arquivo-molde-linha>
            <div data-arquivo-item
                 class="flex items-center gap-3 rounded-lg border border-neutral-300 bg-white px-3 py-2 dark:border-neutral-700 dark:bg-neutral-900">
                <x-ui.icon name="file" class="size-4 shrink-0 text-neutral-400" />

                <span data-arquivo-item-nome class="min-w-0 flex-1 truncate text-sm text-neutral-700 dark:text-neutral-300"></span>

                <button type="button" data-arquivo-item-remover
                        class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-danger-600 focus-visible:ring-4 focus-visible:ring-neutral-400/30 focus-visible:outline-none dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-danger-400">
                    <x-ui.icon name="x" class="size-4" />
                </button>
            </div>
        </template>
    @endif

    <div class="relative">
        {{--
            A caixa é o que o JS esconde (sr-only), como no `x-ui.money`.
            Ela é o `peer`: o quadro ao lado acende quando o nativo dentro
            dela tem o foco do teclado, e apaga quando ele é desligado.
        --}}
        <div class="peer min-w-0" data-arquivo-nativo-caixa>
            <input type="file"
                   id="{{ $id }}"
                   name="{{ $name }}"
                   @if ($accept) accept="{{ $accept }}" @endif
                   @if ($multiple) multiple @endif
                   @required($required)
                   data-arquivo-nativo
                   {{ $attributes->class([
                       'block w-full text-sm text-neutral-700 dark:text-neutral-300',
                       'file:me-3 file:cursor-pointer file:rounded-lg file:border file:border-solid file:px-3 file:py-2',
                       'file:border-neutral-300 file:bg-white file:text-sm file:font-medium file:text-neutral-900',
                       'dark:file:border-neutral-700 dark:file:bg-neutral-900 dark:file:text-white',
                       'disabled:cursor-not-allowed disabled:opacity-60',
                   ]) }}>
        </div>

        {{-- O quadro: clicar abre a escolha (é o rótulo do nativo); soltar um arquivo nele também escolhe. --}}
        <label for="{{ $id }}"
               data-arquivo-area
               hidden
               @class([
                   'relative flex cursor-pointer rounded-xl border-2 border-dashed transition',
                   'hover:border-neutral-400 hover:bg-neutral-50 dark:hover:border-neutral-600 dark:hover:bg-neutral-900',
                   '[&[data-arrastando]]:border-primary-500 [&[data-arrastando]]:bg-primary-50 dark:[&[data-arrastando]]:bg-primary-950/30',
                   'peer-has-focus-visible:ring-4 peer-has-focus-visible:ring-neutral-400/30',
                   'peer-has-disabled:cursor-not-allowed peer-has-disabled:opacity-60 peer-has-disabled:hover:bg-transparent',
                   'border-neutral-300 dark:border-neutral-700' => ! $temErro,
                   'border-danger-400 dark:border-danger-500' => $temErro,
                   'items-center justify-start px-4' => $linha,
                   'items-center justify-center px-6' => ! $linha,
                   $altura,
               ])>
            <div data-arquivo-convite
                 @class([
                     'flex min-w-0 items-center gap-3 text-start' => $linha,
                     'flex flex-col items-center gap-2 text-center' => ! $linha,
                 ])>
                <x-ui.icon :name="$icone" :class="$linha ? 'size-5 shrink-0 text-neutral-400' : 'size-6 shrink-0 text-neutral-400'" />

                <span class="text-sm font-medium text-neutral-700 dark:text-neutral-300">{{ $texto }}</span>

                @if ($hint)
                    <span data-arquivo-dica
                          @class([
                              'text-xs text-neutral-500 dark:text-neutral-400',
                              'hidden truncate sm:inline' => $linha,
                          ])>{{ $hint }}</span>
                @endif
            </div>

            {{-- Um arquivo escolhido: o nome e o tamanho, no lugar do convite. --}}
            <div data-arquivo-escolhido hidden
                 @class([
                     'flex min-w-0 items-center gap-3 pe-8 text-start' => $linha,
                     'flex min-w-0 max-w-full flex-col items-center gap-1 px-8 text-center' => ! $linha,
                 ])>
                <x-ui.icon name="file-check" :class="$linha ? 'size-5 shrink-0 text-primary-600 dark:text-primary-400' : 'size-6 shrink-0 text-primary-600 dark:text-primary-400'" />

                <span data-arquivo-nome class="max-w-full min-w-0 truncate text-sm font-medium text-neutral-700 dark:text-neutral-300"></span>

                <span @class(['text-xs text-neutral-500 dark:text-neutral-400', 'hidden sm:inline' => $linha])>Clique para trocar ou arraste outro</span>
            </div>

            {{-- Enquanto a foto é reduzida: o quadro fica apagado e nada mais é clicável. --}}
            <div data-arquivo-preparando hidden
                 class="absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-white/70 text-sm font-medium text-neutral-700 dark:bg-neutral-950/70 dark:text-neutral-200">
                <span class="size-5 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-600"></span>
                Preparando…
            </div>
        </label>

        @unless ($multiple)
            {{-- Fora do rótulo: um botão dentro dele abriria também a escolha. --}}
            <button type="button" data-arquivo-remover hidden aria-label="Remover arquivo"
                    @class([
                        'absolute end-2 flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-neutral-700 shadow transition',
                        'hover:bg-white hover:text-danger-600 focus-visible:ring-4 focus-visible:ring-neutral-400/30 focus-visible:outline-none',
                        'dark:bg-neutral-900/90 dark:text-neutral-200 dark:hover:bg-neutral-900 dark:hover:text-danger-400',
                        'top-1/2 -translate-y-1/2' => $linha,
                        'top-2' => ! $linha,
                    ])>
                <x-ui.icon name="x" class="size-4" />
            </button>
        @endunless
    </div>

    @if ($temErro)
        <p class="mt-1.5 text-sm text-danger-600 dark:text-danger-400" data-erro-servidor>{{ $erro }}</p>
    @endif
</div>
