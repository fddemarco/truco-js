<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import DominoTile from "./DominoTile.svelte";
  import { isDouble, type Tile } from "./types";

  // What dominó's lessons draw: a line (doubles across) and tiles in someone's hand, each with
  // its caption.
  let { rows }: { rows: { caption?: Text; line?: Tile[]; hand?: Tile[] }[] } = $props();
</script>

<div class="flex flex-col items-center gap-3">
  {#each rows as row, i (i)}
    <div class="flex flex-col items-center gap-1">
      {#if row.caption}
        <span class="text-xs font-semibold text-emerald-50/80">{row.caption[i18n.locale]}</span>
      {/if}
      {#if row.line}
        <div class="flex items-center gap-px">
          {#each row.line as tile, j (j)}
            {@const across = isDouble(tile)}
            <DominoTile {...tile} flat={!across} class={across ? "w-6 sm:w-8" : "w-12 sm:w-16"} />
          {/each}
        </div>
      {:else}
        <div class="flex flex-wrap justify-center gap-1.5">
          {#each row.hand ?? [] as tile, j (j)}
            <DominoTile {...tile} class="w-7 sm:w-9" />
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>
