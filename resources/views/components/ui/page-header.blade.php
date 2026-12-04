@props([
    'title',
    'back' => null,
    'subtitle' => null,
    /*
     * O caminho de navegação, [[rótulo, url], …] (o último sem url). Sem
     * ele, o topo fica só com o título.
     */
    'breadcrumbs' => [],
])

{{--
    O topo de cada tela: o título e, logo à direita dele, o caminho de
    navegação (pequeno, `text-xs`, alinhado pela base do título); as ações
    na outra ponta.

    O slot recebe as ações (busca, botão de criar); `back` põe o "Voltar"
    antes delas, para a ação principal (Salvar, Nova…) ficar na ponta direita.
    As ações alinham pela base, na linha do título.

    O slot `aside` fica ao lado do título, na linha dele, antes do caminho:
    os selos e chips que dizem o estado do que a tela mostra ("Concluída",
    "Em aberto"). Centrados na altura do título; no celular, quando não
    cabem, quebram para baixo dele.

    **Título na barra de cima** (`config('ui.page_title') === 'topbar'`, 1.18.1):
    o título, menor e cortado com "…" quando não cabe, e o caminho vão para a
    `x-ui.topbar`, logo depois do slot `start` (o botão da barra lateral), pela
    pilha `ui-page-title`. No conteúdo ficam os selos e o subtítulo à esquerda e
    as ações à direita; sem nenhum deles, o topo do conteúdo não existe.
--}}
@php
    $naBarra = config('ui.page_title', 'content') === 'topbar';
    $temAcoes = filled($back) || $slot->isNotEmpty();
    $temEsquerda = ! $naBarra || isset($aside) || filled($subtitle);
@endphp

@if ($naBarra)
    @push('ui-page-title')
        <div class="flex min-w-0 items-center gap-3" data-titulo-na-barra>
            <h1 class="truncate text-base font-semibold tracking-tight text-neutral-900 sm:text-lg dark:text-white"
                title="{{ $title }}">{{ $title }}</h1>

            @if (count($breadcrumbs) > 0)
                <x-ui.page-header.breadcrumbs :items="$breadcrumbs" class="hidden min-w-0 md:block" />
            @endif
        </div>
    @endpush
@endif

@if ($temEsquerda || $temAcoes)
    <div {{ $attributes->class([
        'mb-6 flex flex-wrap gap-3',
        'items-end' => ! $naBarra,
        'items-center' => $naBarra,
        'justify-between' => $temEsquerda,
        'justify-end' => ! $temEsquerda,
    ]) }}>
        @if ($temEsquerda)
            <div class="min-w-0">
                @if (! $naBarra)
                    <div class="flex flex-wrap items-end gap-3">
                        @isset($aside)
                            <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <h1 class="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">{{ $title }}</h1>

                                <div {{ $aside->attributes->class(['flex flex-wrap items-center gap-2']) }} data-cabecalho-selos>{{ $aside }}</div>
                            </div>
                        @else
                            <h1 class="text-2xl font-semibold tracking-tight text-neutral-900 dark:text-white">{{ $title }}</h1>
                        @endisset

                        @if (count($breadcrumbs) > 0)
                            <x-ui.page-header.breadcrumbs :items="$breadcrumbs" />
                        @endif
                    </div>
                @elseif (isset($aside))
                    <div {{ $aside->attributes->class(['flex flex-wrap items-center gap-2']) }} data-cabecalho-selos>{{ $aside }}</div>
                @endif

                @if (filled($subtitle))
                    <p @class(['text-sm text-neutral-500 dark:text-neutral-400', 'mt-0.5' => ! $naBarra || isset($aside)])>{{ $subtitle }}</p>
                @endif
            </div>
        @endif

        @if ($temAcoes)
            <div class="flex flex-wrap items-center gap-2">
                @if ($back)
                    <x-ui.button :href="$back" variant="secondary">
                        <x-ui.icon name="arrow-left" class="size-4" />
                        Voltar
                    </x-ui.button>
                @endif

                {{ $slot }}
            </div>
        @endif
    </div>
@endif
