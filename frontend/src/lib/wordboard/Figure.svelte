<script lang="ts">
  import Board from "./Board.svelte";
  import type { Placed } from "./board";
  import Legend from "./Legend.svelte";
  import Tile from "./Tile.svelte";
  import type { Language } from "./types";

  // What the lessons draw: a piece of the board (`window`: row, column, rows and columns)
  // with a play on it, some tiles in a row, or what the squares do.
  let {
    rows,
    placed = [],
    window: crop,
    tiles = "",
    legend = false,
    language = "es",
    small = false,
  }: {
    rows?: string[];
    placed?: Placed[];
    window?: [number, number, number, number];
    tiles?: string;
    legend?: boolean;
    language?: Language;
    /** Beside others, as an option. */
    small?: boolean;
  } = $props();
</script>

<div class="flex w-full flex-col items-center gap-3">
  {#if rows}
    <div style="width: {(crop?.[3] ?? 13) * (small ? 1.55 : 2.4)}rem; max-width: 100%">
      <Board {rows} {placed} {language} window={crop} />
    </div>
  {/if}
  {#if tiles}
    <div class="flex w-full justify-center gap-1 sm:gap-1.5">
      {#each tiles.split("") as letter, i (i)}
        <span class="w-10 min-w-0 sm:w-12"><Tile {letter} {language} /></span>
      {/each}
    </div>
  {/if}
  {#if legend}<Legend />{/if}
</div>
