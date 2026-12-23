<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { fit, lengthOf } from "./layout";
  import Meld from "./Meld.svelte";
  import type { BurakoSideView } from "./types";

  // A side's part of the felt: its name, what it still needs to close, and its juegos, sized so
  // that all of them fit.
  let {
    side,
    name,
    most,
    fresh = [],
    pickable = () => false,
    onPick = () => {},
  }: {
    side: BurakoSideView;
    name: string;
    /** The widest a tile gets, px. */
    most: number;
    /** Places of the juegos the move on screen touched. */
    fresh?: number[];
    /** Whether a juego takes the tiles picked in the hand. */
    pickable?: (index: number) => boolean;
    onPick?: (index: number) => void;
  } = $props();

  let width = $state(0);
  let height = $state(0);
  const lengths = $derived(side.melds.map((m) => lengthOf(m.kind, m.tiles.length)));
  const tile = $derived(fit(lengths, width - 6, height - 8, most));
  const needs = $derived([
    { done: side.canastas > 0, text: t("burako.need.canasta") },
    { done: side.muerto, text: t("burako.need.muerto") },
  ]);
</script>

<section class="flex min-h-0 min-w-0 flex-1 flex-col gap-1">
  <header class="flex h-5 items-center gap-2 text-xs whitespace-nowrap text-emerald-50/85">
    <span class="truncate font-bold text-emerald-50">{name}</span>
    {#each needs as { done, text } (text)}
      <span
        class="rounded-full px-1.5 leading-tight {done
          ? 'bg-amber-300 font-bold text-amber-950'
          : 'bg-black/25'}"
        title={t("burako.needHint")}>{done ? "✓" : "○"} {text}</span
      >
    {/each}
  </header>
  <div class="relative min-h-0 flex-1" bind:clientWidth={width} bind:clientHeight={height}>
    <div class="absolute inset-0 flex flex-wrap content-start p-[3px]" style="gap: {tile * 0.42}px">
      {#each side.melds as meld, i (i)}
        <Meld
          {meld}
          index={i}
          width={tile}
          fresh={fresh.includes(i)}
          onpick={pickable(i) ? () => onPick(i) : null}
        />
      {/each}
    </div>
  </div>
</section>
