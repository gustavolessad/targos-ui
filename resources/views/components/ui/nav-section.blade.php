@props(['label'])

{{--
    Um bloco do menu com título (1.19.0): o nome bem pequeno, em
    maiúsculas, acima dos itens ("Cadastros", "Financeiro"). Para o menu
    longo, em que só o espaço entre os blocos não diz o que cada um reúne.

    Não abre nem fecha (para isso há o `ui.nav-group`): o título só nomeia.

    O bloco sem nenhum item (todos atrás de um `@can` que a pessoa não
    passa) não desenha nada, nem o título: o projeto não precisa repetir
    as permissões em volta da seção.

    Recolhida a barra, não cabe texto em 64px: o título dá lugar a um fio
    curto, que separa os blocos na coluna de ícones. Na barra que espia,
    aberta por cima da tela, o título volta (a variante `recolhida:` não
    vale nela).

    Para o leitor de tela, o bloco é um grupo com o nome no `aria-label`
    (sem `id`: a barra é desenhada duas vezes); o título à vista fica
    escondido dele, para não ser lido duas vezes.
--}}
@if ($slot->hasActualContent())
    <div role="group" aria-label="{{ $label }}" {{ $attributes->class('space-y-0.5') }}>
        {{-- O título das seções do meu-sistema2 (1.19.1): 10px, cinza claro, com mais ar em cima. --}}
        <p aria-hidden="true"
           class="truncate px-3 pt-3 pb-1 text-[10px] font-semibold tracking-wider text-neutral-400 uppercase
                  recolhida:hidden dark:text-neutral-500">
            {{ $label }}
        </p>

        <div aria-hidden="true" class="mx-auto hidden h-px w-6 bg-neutral-200 recolhida:block dark:bg-neutral-700"></div>

        {{ $slot }}
    </div>
@endif
