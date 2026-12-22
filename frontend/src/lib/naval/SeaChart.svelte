<script lang="ts">
  import type { Snippet } from "svelte";
  import { cellName, colOf, LETTERS, rowOf, SIDE } from "./board";
  import type { Sea } from "./show";
  import ShipShape from "./ShipShape.svelte";
  import type { Ship } from "./types";

  // A sea drawn flat, with its letters and numbers: the lessons' and the end's, and what
  // `FlatSeas.svelte` puts its taps on. Water is a ring and a hit a full diamond, so they are
  // told apart without their colours.
  let {
    sea,
    label,
    aimed = [],
    last = [],
    cursor = null,
    bad = null,
    children,
  }: {
    sea: Sea;
    label: string;
    aimed?: readonly number[];
    last?: readonly number[];
    cursor?: number | null;
    /** The ship (by index) that can't stay where it is. */
    bad?: number | null;
    /** What goes over it. */
    children?: Snippet;
  } = $props();

  const lines = Array.from({ length: SIDE + 1 }, (_, i) => i * 10);
  const x = (cell: number) => colOf(cell) * 10 + 5;
  const y = (cell: number) => rowOf(cell) * 10 + 5;
  const isSunk = (ship: Ship) =>
    sea.sunk.some((s) => s.cell === ship.cell && s.kind === ship.kind && s.down === ship.down);
</script>

<svg viewBox="-9 -9 110 110" class="sea" role="group" aria-label={label}>
  <rect class="frame" x="-9" y="-9" width="110" height="110" rx="3" />
  <rect class="water" width="100" height="100" />
  <path class="grid" d={lines.map((n) => `M${n} 0V100M0 ${n}H100`).join("")} />
  {#each [...LETTERS] as letter, i (letter)}
    <text x="-4.5" y={i * 10 + 6.8}>{letter}</text>
    <text x={i * 10 + 5} y="-2.8">{i + 1}</text>
  {/each}
  {#each sea.clear as cell (cell)}<circle class="clear" cx={x(cell)} cy={y(cell)} r="1" />{/each}
  {#each sea.ships as ship, i (i)}
    <ShipShape {ship} sunk={isSunk(ship)} bad={bad === i} />
  {/each}
  {#each last as cell (cell)}
    <rect class="last" x={x(cell) - 4.6} y={y(cell) - 4.6} width="9.2" height="9.2" rx="1" />
  {/each}
  {#each sea.water as cell (cell)}
    <circle class="miss" cx={x(cell)} cy={y(cell)} r="2.1" data-water={cellName(cell)} />
  {/each}
  {#each sea.hits as cell (cell)}
    <path
      class="hit"
      d="M{x(cell)} {y(cell) - 3.6}l3.6 3.6l-3.6 3.6l-3.6-3.6Z"
      data-hit={cellName(cell)}
    />
  {/each}
  {#each aimed as cell (cell)}
    <g class="aim" transform="translate({x(cell)} {y(cell)})" data-aimed={cellName(cell)}>
      <circle r="3.4" />
      <path d="M0-5v3M0 5v-3M-5 0h3M5 0h-3" />
    </g>
  {/each}
  {#if cursor !== null}
    <rect class="cursor" x={x(cursor) - 5} y={y(cursor) - 5} width="10" height="10" />
  {/if}
  {@render children?.()}
</svg>

<style>
  .sea {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    touch-action: manipulation;
  }
  .frame {
    fill: #5e3015;
  }
  .water {
    fill: #0d4a5c;
  }
  .grid {
    stroke: rgb(214 240 245 / 0.28);
    stroke-width: 0.35;
  }
  text {
    fill: #f3dfb6;
    font-size: 5.4px;
    font-weight: 700;
    text-anchor: middle;
  }
  .clear {
    fill: rgb(214 240 245 / 0.5);
  }
  .miss {
    fill: none;
    stroke: #f5f8f7;
    stroke-width: 1.2;
  }
  .hit {
    fill: #e23b2e;
    stroke: #ffe1d6;
    stroke-width: 0.6;
  }
  .last {
    fill: rgb(253 230 138 / 0.14);
    stroke: #fde68a;
    stroke-width: 0.6;
  }
  .aim {
    fill: none;
    stroke: #fcd34d;
    stroke-width: 1;
  }
  .cursor {
    fill: none;
    stroke: #fff;
    stroke-width: 0.8;
    stroke-dasharray: 2 1.4;
  }
</style>
