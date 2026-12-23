<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import CardFace from "./Card.svelte";
  import { stacked, STEP, TALL } from "./layout";
  import { CANASTA, isWild } from "./rules";
  import { numberText } from "./text";
  import type { Card } from "./types";

  // One juego on the felt: its cards one under the other, the number showing on each; a canasta
  // is squared up into a pile, with a band that says whether it is clean.
  let {
    number,
    cards,
    width,
    fresh = false,
    ghost = false,
    onpick = null,
  }: {
    number: number;
    cards: readonly Card[];
    /** Of a card, px. */
    width: number;
    /** Something was just laid down here. */
    fresh?: boolean;
    /** Set aside to open with, not laid down yet. */
    ghost?: boolean;
    /** What a tap does, when the juego takes the cards picked in the hand. */
    onpick?: (() => void) | null;
  } = $props();

  const canasta = $derived(cards.length >= CANASTA);
  const clean = $derived(!cards.some(isWild));
  const drawn = $derived(canasta ? stacked(cards).slice(-1) : stacked(cards));
  const height = $derived(width * (TALL + (drawn.length - 1) * STEP));
  const label = $derived(
    t(!canasta ? "canasta.meld" : clean ? "canasta.meldClean" : "canasta.meldDirty", {
      number: numberText(number),
      n: cards.length,
    }),
  );
</script>

<button
  type="button"
  class="meld relative shrink-0 rounded-md transition {onpick
    ? 'ring-3 ring-amber-300 hover:-translate-y-0.5'
    : ''} {ghost
    ? 'opacity-85 outline-2 outline-offset-2 outline-amber-200/70 outline-dashed'
    : ''}"
  class:fresh
  class:pile={canasta}
  style="width: {width}px; height: {height}px; --w: {width}px"
  disabled={!onpick}
  aria-label={label}
  title={label}
  data-testid="meld-{number}"
  onclick={() => onpick?.()}
>
  {#each drawn as card, i (i)}
    <CardFace {card} class="absolute left-0" style="width: {width}px; top: {i * STEP * width}px" />
  {/each}
  {#if canasta}
    <span class="band {clean ? 'bg-amber-300 text-amber-950' : 'bg-[#1f2937] text-[#f8fafc]'}"
      >{t(clean ? "canasta.clean" : "canasta.dirty")}</span
    >
  {/if}
  <span class="count" aria-hidden="true">{cards.length}</span>
</button>

<style>
  .band {
    position: absolute;
    inset-inline: 0;
    top: 54%;
    padding-block: 0.1em;
    font-size: max(0.5rem, calc(var(--w) * 0.24));
    font-weight: 800;
    line-height: 1.1;
    text-align: center;
  }
  .count {
    position: absolute;
    right: -0.3rem;
    bottom: -0.3rem;
    min-width: 1.05rem;
    border-radius: 9999px;
    padding-inline: 0.2rem;
    background: rgb(20 12 6 / 0.85);
    color: #fff7e0;
    font-size: 0.65rem;
    font-weight: 800;
    line-height: 1.05rem;
    text-align: center;
    font-variant-numeric: tabular-nums;
  }
  /* the edges of the cards under the top one */
  .pile {
    box-shadow:
      2px 2px 0 -0.5px #e9dcc0,
      3px 3px 0 0 #3b2a1a,
      5px 5px 0 -0.5px #e9dcc0,
      6px 6px 0 0 #3b2a1a;
  }
  .fresh {
    animation: laid calc(0.45s / var(--pace, 1)) ease-out;
  }
  @keyframes laid {
    from {
      transform: translateY(-0.6rem) scale(1.08);
      filter: brightness(1.35);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fresh {
      animation: none;
    }
  }
</style>
