<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import BurakoTile from "./BurakoTile.svelte";
  import { lengthOf, stepOf, TALL } from "./layout";
  import { placeNumber } from "./rules";
  import { shortText } from "./text";
  import type { MeldView, Tile } from "./types";

  // One juego on the felt: an escalera with its tiles in a row, a pierna with them overlapped.
  // The comodín says what it stands for, and a canasta wears a band that says which kind.
  let {
    meld,
    width,
    index = 0,
    fresh = false,
    onpick = null,
  }: {
    meld: Pick<MeldView, "kind" | "tiles" | "wild" | "number" | "canasta" | "pure">;
    /** Of a tile, px. */
    width: number;
    /** Its place in its side. */
    index?: number;
    /** Something was just laid down here. */
    fresh?: boolean;
    /** What a tap does, when the juego takes the tiles picked in the hand. */
    onpick?: (() => void) | null;
  } = $props();

  const tiles = $derived(meld.tiles as Tile[]);
  const label = $derived(
    t(!meld.canasta ? "burako.meld" : meld.pure ? "burako.meldPure" : "burako.meldImpure", {
      kind: t(`burako.kind.${meld.kind}`),
      tiles: shortText(tiles),
      n: tiles.length,
    }),
  );
</script>

<button
  type="button"
  class="meld relative shrink-0 {onpick ? 'takes' : ''}"
  class:fresh
  class:pura={meld.canasta && meld.pure}
  class:impura={meld.canasta && !meld.pure}
  style="width: {lengthOf(meld.kind, tiles.length) * width}px; height: {TALL *
    width}px; --w: {width}px"
  disabled={!onpick}
  aria-label={label}
  title={label}
  data-testid="meld-{index}"
  onclick={() => onpick?.()}
>
  {#each tiles as tile, i (i)}
    <BurakoTile
      {tile}
      class="absolute top-0"
      style="width: {width}px; left: {i * stepOf(meld.kind) * width}px"
    />
    {#if i === meld.wild}
      <span class="stands" style="left: {i * stepOf(meld.kind) * width}px"
        >{placeNumber(meld, i)}</span
      >
    {/if}
  {/each}
  {#if meld.canasta}
    <span class="band">{t(meld.pure ? "burako.pure" : "burako.impure")}</span>
  {/if}
</button>

<style>
  .meld {
    border-radius: calc(var(--w) * 0.15);
    transition: transform 0.12s ease-out;
  }
  .takes {
    outline: 3px solid #fcd34d;
    outline-offset: 2px;
  }
  .takes:hover {
    transform: translateY(-2px);
  }
  .pura {
    box-shadow: 0 0 0 2px #fcd34d;
  }
  .impura {
    box-shadow: 0 0 0 2px #1f2937;
  }
  .band {
    position: absolute;
    right: -2px;
    bottom: -0.35rem;
    border-radius: 0.3rem;
    padding: 0 0.3rem;
    font-size: max(0.6rem, calc(var(--w) * 0.34));
    font-weight: 800;
    line-height: 1.3;
  }
  .pura .band {
    background: #fcd34d;
    color: #451a03;
  }
  .impura .band {
    background: #1f2937;
    color: #f8fafc;
  }
  /* what the comodín stands for */
  .stands {
    position: absolute;
    top: 0;
    width: calc(var(--w) * 0.52);
    margin-left: calc(var(--w) * 0.48);
    border-radius: 0 calc(var(--w) * 0.14) 0 calc(var(--w) * 0.14);
    background: #6d28d9;
    color: #fff;
    font-size: max(0.5rem, calc(var(--w) * 0.36));
    font-weight: 800;
    line-height: 1.2;
    text-align: center;
  }
  .fresh {
    animation: laid calc(0.45s / var(--pace, 1)) ease-out;
  }
  @keyframes laid {
    from {
      transform: translateY(-0.6rem) scale(1.06);
      filter: brightness(1.35);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fresh {
      animation: none;
    }
  }
</style>
