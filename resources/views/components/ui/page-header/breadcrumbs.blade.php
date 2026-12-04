@props([
    // [[rótulo, url], …]; o último sem url.
    'items' => [],
])

{{-- O caminho de navegação do `x-ui.page-header`, no conteúdo ou na barra de cima. --}}
<nav aria-label="Caminho" {{ $attributes }}>
    <ol class="flex flex-wrap items-center gap-1 text-xs text-neutral-500 dark:text-neutral-400">
        @foreach ($items as [$rotulo, $url])
            <li class="flex min-w-0 items-center gap-1">
                @if (! $loop->first)
                    <x-ui.icon name="chevron-right" class="size-3 shrink-0 text-neutral-400 dark:text-neutral-600" />
                @endif

                @if ($url && ! $loop->last)
                    <a href="{{ $url }}" data-migalha
                       class="truncate transition hover:text-neutral-900 dark:hover:text-white">{{ $rotulo }}</a>
                @else
                    <span aria-current="page" data-migalha
                          class="truncate text-neutral-700 dark:text-neutral-300">{{ $rotulo }}</span>
                @endif
            </li>
        @endforeach
    </ol>
</nav>
