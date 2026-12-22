<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import DominoTile from "./DominoTile.svelte";
  import { layoutLine, reachFor, unitFor, type Placed } from "./layout";
  import { sameTile, tileKey, type Side, type Tile } from "./types";

  // The line of tiles on the felt, as big as fits: at the table and in the lessons. `ghost` is
  // a tile picked from the hand that can go at several ends: each place is a button.
  let {
    line,
    first = 0,
    ghost = null,
    sides = [],
    fresh = null,
    hinted = null,
    maxUnit,
    onPlace,
  }: {
    line: readonly Tile[];
    first?: number;
    ghost?: Tile | null;
    sides?: readonly Side[];
    /** The tile just put down: it drops in. */
    fresh?: Tile | null;
    /** Assisted mode: the end the hint picks. */
    hinted?: Side | null;
    /** The biggest half a tile may be (px); by default, more on a big felt. */
    maxUnit?: number;
    onPlace?: (side: Side) => void;
  } = $props();

  let width = $state(0);
  let height = $state(0);

  /** A tile's box before it is scaled (px of half a tile). */
  const BASE = 40;
  const reach = $derived(reachFor(width || 320, height || 240));
  const layout = $derived(layoutLine(line, first, reach));
  const roomy = $derived(Math.min(46, Math.max(30, Math.min(width, height) / 14)));
  const unit = $derived(unitFor(layout, width || 320, height || 240, maxUnit ?? roomy));
  const centre = $derived({
    x: (layout.box.left + layout.box.right) / 2,
    y: (layout.box.top + layout.box.bottom) / 2,
  });

  const place = (p: Placed) =>
    `left: ${p.x * BASE}px; top: ${p.y * BASE}px; width: ${(p.flat ? 2 : 1) * BASE}px; height: ${(p.flat ? 1 : 2) * BASE}px`;
</script>

<div
  class="relative h-full min-h-0 w-full overflow-hidden"
  bind:clientWidth={width}
  bind:clientHeight={height}
  data-testid="line"
  role="group"
  aria-label={t("domino.line")}
>
  <div
    class="line absolute top-1/2 left-1/2 h-0 w-0"
    style="transform: scale({unit / BASE}) translate({-centre.x * BASE}px, {-centre.y * BASE}px)"
  >
    {#each layout.tiles as p, i (tileKey(line[i]))}
      <div class="absolute -translate-x-1/2 -translate-y-1/2 p-px" style={place(p)}>
        <div class={fresh && sameTile(fresh, line[i]) ? "drop" : ""}>
          <DominoTile a={p.first} b={p.second} flat={p.flat} class="h-full w-full" />
        </div>
      </div>
    {/each}
    {#if ghost}
      {#each sides as side (side)}
        {@const p = layout.at(side, ghost)}
        <button
          type="button"
          class="ghost absolute -translate-x-1/2 -translate-y-1/2 rounded-lg"
          style={place(p)}
          aria-label={t(side === "izquierda" ? "domino.putLeft" : "domino.putRight")}
          onclick={() => onPlace?.(side)}
        >
          <DominoTile a={p.first} b={p.second} flat={p.flat} class="h-full w-full opacity-60" />
          {#if hinted === side}
            <span class="absolute -top-3 -left-2 text-xl" title={t("table.hint")}>💡</span>
          {/if}
        </button>
      {/each}
    {/if}
  </div>
</div>

<style>
  .line {
    transition: transform 0.35s ease-out;
  }
  .drop {
    animation: drop 0.35s ease-out;
  }
  @keyframes drop {
    from {
      transform: scale(1.5);
      opacity: 0;
    }
  }
  .ghost {
    outline: 3px dashed #fcd34d;
    outline-offset: 2px;
    background: rgb(252 211 77 / 0.25);
  }
  /* A finger needs more than a small tile. */
  .ghost::after {
    content: "";
    position: absolute;
    inset: -0.75rem;
  }
  @media (prefers-reduced-motion: reduce) {
    .line {
      transition: none;
    }
    .drop {
      animation: none;
    }
  }
</style>
