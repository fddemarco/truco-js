<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import BurakoTile from "./BurakoTile.svelte";
  import Meld from "./Meld.svelte";
  import { arrange, CANASTA } from "./rules";
  import type { Tile } from "./types";

  // What burako's lessons draw: tiles in a row, or juegos as they lie on the table, each with its
  // caption. A tile that is null lies face down.
  let { rows }: { rows: { caption?: Text; tiles?: (Tile | null)[]; melds?: Tile[][] }[] } =
    $props();
  const laid = (tiles: Tile[]) => {
    const juego = arrange(tiles)!;
    return { ...juego, canasta: tiles.length >= CANASTA, pure: juego.wild === null };
  };
</script>

<div class="flex flex-col items-center gap-3">
  {#each rows as row, i (i)}
    <div class="flex max-w-full flex-col items-center gap-1.5">
      {#if row.caption}
        <span class="text-xs font-semibold text-emerald-50/80">{row.caption[i18n.locale]}</span>
      {/if}
      {#if row.melds}
        <div class="flex flex-wrap justify-center gap-3">
          {#each row.melds as tiles, j (j)}
            <Meld meld={laid(tiles)} width={tiles.length > 8 ? 24 : 32} />
          {/each}
        </div>
      {:else}
        <div class="flex flex-wrap justify-center gap-1">
          {#each row.tiles ?? [] as tile, j (j)}
            <BurakoTile {tile} class={(row.tiles?.length ?? 0) > 5 ? "w-7" : "w-9 sm:w-11"} />
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>
