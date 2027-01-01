<script lang="ts" module>
  /** A level as the path draws it: a Spanish card, or its number (`mark`, or its place on the path)
   * when it has none. */
  export type PathLevel = {
    id: string;
    title: string;
    summary: string;
    card?: { number: number; suit: Suit };
    mark?: string;
    /** Its stars, once finished. */
    stars?: 1 | 2 | 3;
  };
  /** `locked` says what opens a group that is still closed. */
  export type PathGroup = { id: string; name?: string; levels: PathLevel[]; locked?: string };
</script>

<script lang="ts">
  import type { Suit } from "$lib/cards";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { t } from "$lib/i18n.svelte";

  /**
   * A learning path: the next level on top with its one button, then every level as a tile on
   * the felt, in order. A tile says only its name and its stars; what a level is about is said
   * by the next one and by the tile's tooltip. Nearly every level is open. A group still
   * locked says what opens it, and shows its levels without a way in.
   */
  let { groups, base, onreset }: { groups: PathGroup[]; base: string; onreset: () => void } =
    $props();

  const levels = $derived(groups.flatMap((group) => group.levels));
  const open = $derived(groups.filter((group) => !group.locked).flatMap((group) => group.levels));
  const next = $derived(open.find((level) => !level.stars));
  const started = $derived(levels.some((level) => level.stars));
  const finished = (group: PathGroup) => group.levels.filter((level) => level.stars).length;
  const number = (level: PathLevel) => levels.indexOf(level) + 1;
</script>

{#snippet face(level: PathLevel, size: string)}
  {#if level.card}
    <PlayingCard number={level.card.number} suit={level.card.suit} class={size} />
  {:else}
    <span
      class="flex aspect-square items-center justify-center rounded-2xl border border-amber-100/25 bg-[var(--panel-dark)] text-2xl font-black text-amber-100 {size}"
      aria-hidden="true">{level.mark ?? number(level)}</span
    >
  {/if}
{/snippet}

{#if next}
  <a
    href="{base}/{next.id}"
    class="group theme-table table-panel flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl p-4 focus-visible:outline-2 focus-visible:outline-amber-400"
    data-testid="up-next"
  >
    <span class="shrink-0" aria-hidden="true">{@render face(next, "w-14 sm:w-16")}</span>
    <span class="min-w-0 flex-1">
      <span class="block text-xl font-black text-amber-200">{next.title}</span>
      <span class="block text-sm text-amber-50/90">{next.summary}</span>
    </span>
    <span
      class="btn btn-primary flex min-h-12 items-center justify-center px-8 text-base font-bold group-hover:brightness-110 max-sm:w-full"
      >{started ? t("learn.continue") : t("learn.start")}</span
    >
  </a>
{:else if open.length === levels.length}
  <p class="note">{t("learn.allDone")}</p>
{/if}

<div class="theme-table table-panel space-y-6 rounded-2xl p-3 sm:p-5" data-testid="learn-tree">
  {#each groups as group (group.id)}
    <section class="space-y-2" data-group={group.id} aria-label={group.name}>
      {#if group.name}
        <h2 class="flex items-baseline justify-between px-1 font-black text-amber-200">
          {group.name}
          <span
            class="text-sm font-semibold text-amber-50/80 tabular-nums"
            aria-label={t("learn.done", { n: finished(group), total: group.levels.length })}
            >{finished(group)}/{group.levels.length}</span
          >
        </h2>
      {/if}
      {#if group.locked}
        <p class="px-1 text-sm text-amber-50/90" data-testid="locked">{group.locked}</p>
      {/if}
      <ol class="felt-inset grid grid-cols-3 gap-y-5 rounded-xl px-2 py-4 sm:grid-cols-6">
        {#each group.levels as level (level.id)}
          <li class="relative">
            <!-- The path: a dotted line behind the tiles, from the first to the last. -->
            {#if !group.locked}
              <span class="path" class:tile={!level.card} aria-hidden="true"></span>
            {/if}
            {#if group.locked}
              <span class="relative flex flex-col items-center gap-2 px-1 text-center opacity-50">
                <span class="p-1" aria-hidden="true">{@render face(level, "w-14 sm:w-16")}</span>
                <span class="text-sm leading-tight font-bold text-amber-50">{level.title}</span>
              </span>
            {:else}
              <a
                href="{base}/{level.id}"
                class="group relative flex flex-col items-center gap-2 px-1 text-center focus-visible:outline-2 focus-visible:outline-amber-300"
                title={level.summary}
                aria-current={level === next ? "step" : undefined}
              >
                <span
                  class="relative rounded-xl p-1 transition group-hover:-translate-y-1 {level ===
                  next
                    ? 'bg-amber-400'
                    : ''}"
                  aria-hidden="true"
                >
                  {@render face(level, "w-14 sm:w-16")}
                </span>
                <span class="text-sm leading-tight font-bold text-amber-50">{level.title}</span>
                {#if level.stars}
                  <span
                    class="absolute top-0 right-[calc(50%-2.5rem)] rounded-full bg-emerald-700 px-1.5 py-0.5 text-[0.65rem] leading-none tracking-tighter text-amber-200 shadow sm:right-[calc(50%-2.75rem)]"
                    role="img"
                    aria-label="{level.stars}/3">{"★".repeat(level.stars)}</span
                  >
                {/if}
              </a>
            {/if}
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

{#if started}
  <div class="text-right">
    <button type="button" class="min-h-11 text-sm text-slate-600 underline" onclick={onreset}>
      {t("learn.reset")}
    </button>
  </div>
{/if}

<style>
  .path {
    position: absolute;
    /* The middle of a card (w-14, 2:3) inside its padding. */
    top: 3rem;
    left: 0;
    right: 0;
    border-top: 3px dotted color-mix(in srgb, var(--table-line) 45%, transparent);
  }
  .path.tile {
    top: 2rem;
  }
  li:first-child > .path {
    left: 50%;
  }
  li:last-child > .path {
    right: 50%;
  }
  li:only-child > .path {
    display: none;
  }
</style>
