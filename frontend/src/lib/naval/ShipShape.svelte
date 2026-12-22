<script lang="ts">
  import { colOf, LENGTH, rowOf } from "./board";
  import { DECKS, hullPath } from "./hulls";
  import type { Ship } from "./types";

  // A ship seen from above, on a board whose cells are 10 wide (an SVG group).
  let { ship, sunk = false, bad = false }: { ship: Ship; sunk?: boolean; bad?: boolean } = $props();
  const deck = $derived(DECKS[ship.kind]);
  const at = $derived(
    `translate(${colOf(ship.cell) * 10} ${rowOf(ship.cell) * 10})` +
      (ship.down ? " translate(10 0) rotate(90)" : ""),
  );
</script>

<g class="ship" class:sunk class:bad transform={at} data-ship={ship.kind}>
  <path class="hull" d={hullPath(ship.kind)} />
  {#if deck.line}
    <path class="line" d="M5 5H{LENGTH[ship.kind] * 10 - 5}" stroke-dasharray="3 2" />
  {/if}
  {#each deck.boxes as [x, w, h, y = 5] (x)}
    <rect class="top" x={x - w} y={y - h} width={2 * w} height={2 * h} rx="0.6" />
  {/each}
  {#each deck.guns as [x, way] (x)}
    <path class="gun" d="M{x} 4.4h{way * 4}M{x} 5.6h{way * 4}" />
    <circle class="top" cx={x} cy="5" r="1.7" />
  {/each}
</g>

<style>
  .hull {
    fill: #a9b4b8;
    stroke: #39474e;
    stroke-width: 0.5;
  }
  .top {
    fill: #dfe5e4;
    stroke: #4c5a61;
    stroke-width: 0.35;
  }
  .gun {
    stroke: #39474e;
    stroke-width: 0.6;
  }
  .line {
    stroke: #f5efdc;
    stroke-width: 0.6;
  }
  .sunk .hull {
    fill: #4b4340;
    stroke: #1d1715;
  }
  .sunk .top {
    fill: #6b5f59;
  }
  .bad .hull {
    fill: #d98a7f;
    stroke: #7f1d1d;
  }
</style>
