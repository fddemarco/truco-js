<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName, type Suit } from "$lib/cards";
  import { cardKeys, fanLayout, fanWidth } from "$lib/game";
  import { cssLength, type Length } from "$lib/view";
  import PlayingCard from "./PlayingCard.svelte";
  import EffectCard from "./party/EffectCard.svelte";

  interface Props {
    /** Face-up cards (the viewer's), or a number of face-down ones (everyone else's). */
    cards: CardModel[] | number;
    /** Card width: px, or a CSS length (the table sizes cards from its room). */
    width: Length;
    /** Fan the cards out (the viewer's own hand); otherwise they sit closed. */
    open?: boolean;
    playable?: (card: CardModel) => boolean;
    onPlay?: (card: CardModel) => void;
    label?: string;
  }

  let { cards, width, open = false, playable = () => false, onPlay, label }: Props = $props();

  const faces = $derived(typeof cards === "number" ? null : cards);
  const n = $derived(typeof cards === "number" ? cards : cards.length);
  const keys = $derived(faces ? cardKeys(faces) : null);
  const spread = $derived(open);
  const layout = $derived(fanLayout(n, spread));
  // Every size below is in card widths (--w), so the hand follows a CSS length.
  const w = $derived(cssLength(width));
</script>

{#if n > 0}
  <div
    class="hand relative"
    style="--w: {w}; width: calc({fanWidth(n, spread)} * var(--w)); height: calc(1.8 * var(--w))"
    role="group"
    aria-label={label}
    data-open={spread}
    data-testid="hand"
  >
    {#each layout as pos, i (keys ? keys[i] : i)}
      {@const card = faces?.[i]}
      {@const can = card ? playable(card) : false}
      <div
        class="slot absolute top-0"
        style="left: calc({pos.x} * var(--w)); transform: translateY(calc({pos.lift +
          0.12} * var(--w))) rotate({pos.rotate}deg); z-index: {i}"
      >
        {#if card}
          <button
            type="button"
            class="hand-card relative block rounded-[4%/2.7%] {can ? 'playable' : ''}"
            disabled={!can}
            aria-label={cardName(card.number, card.suit as Suit)}
            onclick={() => onPlay?.(card)}
          >
            <EffectCard {card} width="var(--w)" />
          </button>
        {:else}
          <PlayingCard faceDown class="shadow-md" style="width: var(--w)" />
        {/if}
      </div>
    {/each}
  </div>
{:else}
  <!-- No cards left (the end of the mano): keep the hand's height, so the table doesn't move. -->
  <div
    style="--w: {w}; height: calc(1.8 * var(--w))"
    aria-hidden="true"
    data-testid="empty-hand"
  ></div>
{/if}

<style>
  .hand,
  .slot {
    transition:
      width 0.25s ease-out,
      left 0.25s ease-out,
      transform 0.25s ease-out;
  }
  /* Not `.card`: that is the white panel in app.css. */
  .hand-card {
    transition: transform 0.15s ease-out;
  }
  .hand-card.playable {
    box-shadow:
      0 0 0 3px #34d399,
      0 8px 18px rgba(0, 0, 0, 0.35);
  }
  .hand-card.playable:hover,
  .hand-card.playable:focus-visible {
    transform: translateY(-14px);
  }
  @media (prefers-reduced-motion: reduce) {
    .hand,
    .slot,
    .hand-card {
      transition: none;
    }
  }
</style>
