@props([
    // O `id` da gaveta com a barra lateral: põe o botão de menu, que só aparece abaixo do `lg`.
    'menu' => null,
    // Sem o fundo e a linha de baixo: para a barra dentro de uma moldura que já tem fundo.
    // Aí quem fica fixo no topo é a moldura (a barra fixa só dentro de quem a contém).
    'transparent' => false,
])

{{--
    A barra superior do painel.

    O slot `start` fica na ponta esquerda — o botão que recolhe a barra
    lateral. O que o layout puser no slot principal fica na ponta
    direita: o botão de tema, a conta de quem está logado.

    `menu` é para o painel sem barra recolhível: só o botão que abre a
    gaveta no celular. Quem usa o `ui.sidebar-toggle` não precisa dele.

    Fixa no topo ao rolar (21/11/2026), com o fundo da área de conteúdo e
    uma linha fina embaixo: o conteúdo passa por baixo dela.

    Logo depois do `start` fica a pilha `ui-page-title`: o título do
    `x-ui.page-header` quando `config('ui.page_header')` é `topbar` (1.18.1).
    Ela ocupa o meio e encolhe antes dos botões da direita; vazia, é só o
    espaço que empurra o slot principal para a ponta.

    **A barra secundária** (1.18.1), embaixo, com a linha que a separa e o
    fundo da barra lateral (`data-barra-secundaria`), fixa junto:
    - à esquerda, a pilha `ui-page-tabs` — o `x-ui.tabs` de navegação com
      `topbar`;
    - à direita, a pilha `ui-page-actions` — as ações do `x-ui.page-header`
      — e, abaixo do `lg`, antes delas, a `ui-page-filters` — o "Filtros" do
      `x-ui.filter-bar`.
    Abaixo do `lg`, os botões descem para uma linha própria, todos da mesma
    largura. Sem nenhuma das três, a barra secundária não existe.

    A linha fina de baixo é sombra de dentro, e não borda: sem a barra
    secundária, a barra mede exatamente 56px. A altura de verdade vai para
    `--altura-barra-superior` no `<html>` (`ligarBarraSuperior`), que o
    `x-ui.content` e o `scroll-padding-top` descontam.
--}}
@php
    $abas = trim($__env->yieldPushContent('ui-page-tabs'));
    $acoes = trim($__env->yieldPushContent('ui-page-actions'));
    $filtros = trim($__env->yieldPushContent('ui-page-filters'));
@endphp
<header data-barra-superior {{ $attributes->class([
    'sticky top-0 z-30',
    'bg-painel shadow-[inset_0_-1px_0_var(--color-neutral-200)] dark:bg-painel-dark dark:shadow-[inset_0_-1px_0_var(--color-neutral-800)]' => ! $transparent,
]) }}>
    <div class="flex h-14 items-center gap-3 px-4 sm:px-6">
        @if ($menu)
            <x-ui.button type="button" variant="ghost" size="icon"
                         data-abre-offcanvas="{{ $menu }}"
                         aria-label="Abrir menu"
                         class="lg:hidden">
                <x-ui.icon name="menu" class="size-5" />
            </x-ui.button>
        @endif

        {{ $start ?? '' }}

        <div class="flex min-w-0 flex-1 items-center">@stack('ui-page-title')</div>

        {{ $slot }}
    </div>

    @if ($abas !== '' || $acoes !== '' || $filtros !== '')
        <div data-barra-secundaria
             class="border-t border-neutral-200 bg-white shadow-[inset_0_-1px_0_var(--color-neutral-200)] dark:border-neutral-800 dark:bg-neutral-900 dark:shadow-[inset_0_-1px_0_var(--color-neutral-800)]">
            <div class="flex flex-col px-4 sm:px-6 lg:min-h-12 lg:flex-row lg:items-center lg:gap-4">
                @if ($abas !== '')
                    <div class="min-w-0 lg:flex-1" data-faixa-abas>{!! $abas !!}</div>
                @endif

                {{-- Abaixo do lg, uma linha de botões da mesma largura (a grade de colunas iguais); dali para cima, à direita. --}}
                @if ($acoes !== '' || $filtros !== '')
                    <div data-barra-acoes
                         class="grid auto-cols-fr grid-flow-col items-center gap-2 py-2 lg:ms-auto lg:flex lg:py-1.5">
                        {!! $filtros !!}
                        {!! $acoes !!}
                    </div>
                @endif
            </div>
        </div>
    @endif
</header>
