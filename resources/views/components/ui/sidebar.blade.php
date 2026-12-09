@props([
    // O botão que recolhe a barra fica dentro dela, à direita do logo, e a barra recolhida espia (1.18.1).
    'collapsible' => false,
])

{{--
    A moldura da barra lateral do painel.

    Acompanha o tema: branca no claro, preta no escuro. O projeto entra
    com o conteúdo: o slot `logo`, o slot `symbol` (o logo reduzido, para
    a barra recolhida), o slot `top` (opcional: um atalho acima da lista,
    como o `ui.sidebar-action`), o slot `footer` (opcional: preso embaixo,
    fora da rolagem — a versão do sistema, por exemplo) e, no slot
    principal, os itens (`ui.nav-item`, `ui.nav-group` e, para dar nome a
    um bloco, `ui.nav-section`). O modelo
    `admin/sidebar` do pacote é um exemplo completo.

    Cada bloco de itens é uma `div` com `space-y-0.5`; os blocos se
    separam pelo espaço. O bloco com título é o `ui.nav-section` (1.19.0):
    o nome bem pequeno em cima, e um fio no lugar dele com a barra recolhida.

    O layout desenha a barra duas vezes (fixa no computador, gaveta no
    celular): o que tiver `id` dentro dela precisa de um por desenho.

    Recolhida (`recolhida:`, pelo botão `ui.sidebar-toggle`), vira uma
    coluna de ícones: o logo dá lugar ao símbolo. As margens laterais
    ficam as mesmas (`px-3`), e o item vira um bloco de 40px de largura
    (28px de altura) numa barra de 64px. A largura é do layout, que é
    quem a posiciona.

    Compacta: os itens com `py-1.5` e o ícone de 16px (`size-4`), e os
    blocos a `space-y-2` um do outro — o menu de uma loja inteira cabe
    numa tela de notebook sem rolar.

    Uma linha fina na borda direita, a mesma da barra superior
    (21/11/2026): sem a sombra do conteúdo, só o branco sobre o cinza-claro
    mal separava as duas. No escuro também (1.18.1), na cor da linha da
    barra secundária (`neutral-800`), que tem o mesmo fundo da barra lateral.

    `collapsible` (1.18.1): o botão que recolhe a barra mora nela, na ponta
    direita da linha do logo, e não na barra superior. Recolhida, a barra
    espia: o mouse por cima (ou o foco do teclado) a abre inteira, por cima
    da tela, e ela recolhe de novo quando o mouse sai (`data-espiando`,
    sidebar.js e espiada.js). O botão só aparece com ela aberta: recolhe a
    barra aberta e, na que espia, a mantém aberta — o ícone troca pelo
    `data-sidebar` do <html>, e não pela variante `recolhida:`, que não vale
    na barra que espia. Na gaveta do celular ele não aparece (a gaveta tem
    o X e não recolhe): ali quem abre a gaveta é o `ui.sidebar-toggle` da
    barra superior, com `lg:hidden`.
--}}
{{--
    `overflow-hidden` na barra que espia: ao abrir, a largura anima de 64px
    à cheia, e o logo e o botão já estão à vista — sem o corte, passariam
    por cima da tela durante a animação. A sombra separa a barra aberta por
    cima do conteúdo.
--}}
<nav data-barra @if ($collapsible) data-barra-espia @endif {{ $attributes->class([
    'flex h-full flex-col border-e border-neutral-200 bg-white text-sm dark:border-neutral-800 dark:bg-neutral-900',
    'overflow-hidden transition-shadow duration-200 data-espiando:shadow-xl' => $collapsible,
]) }}>
    @isset($logo)
        <div class="flex h-20 shrink-0 items-center px-5 recolhida:justify-center recolhida:overflow-hidden recolhida:px-0">
            {{-- `contents`: o envelope não entra no layout; existe só para o logo poder sumir. --}}
            <div @class(['contents', 'recolhida:hidden' => isset($symbol)])>
                {{ $logo }}
            </div>

            @isset($symbol)
                <div class="hidden recolhida:block">
                    {{ $symbol }}
                </div>
            @endisset

            {{-- O `-me-2` alinha a ponta do botão à dos itens (`px-3`), e não à do logo (`px-5`). --}}
            @if ($collapsible)
                <x-ui.button type="button" variant="ghost" size="icon"
                             data-recolhe-barra
                             aria-label="Recolher o menu" title="Recolher o menu"
                             class="ms-auto -me-2 recolhida:hidden [[data-offcanvas]_&]:hidden">
                    <x-ui.icon name="panel-left-close" class="size-5 [[data-sidebar=recolhida]_&]:hidden" />
                    <x-ui.icon name="panel-left-open" class="hidden size-5 [[data-sidebar=recolhida]_&]:block" />
                </x-ui.button>
            @endif
        </div>
    @endisset

    @isset($top)
        <div class="relative px-3 pb-2">
            {{ $top }}
        </div>
    @endisset

    <div class="scroll-discreto flex-1 space-y-2 overflow-y-auto px-3 py-2">
        {{ $slot }}
    </div>

    {{-- O rodapé fica preso embaixo: a lista rola por cima dele, e ele não sai do lugar. --}}
    @isset($footer)
        <div class="shrink-0 border-t border-neutral-100 px-3 py-2 dark:border-neutral-800">
            {{ $footer }}
        </div>
    @endisset
</nav>
