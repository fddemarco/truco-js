<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName } from "$lib/cardText";
  import { type Suit } from "$lib/cards";
  import { cardKeys, fanLayout, fanWidth } from "$lib/game";
  import { cssLength, type Length } from "$lib/view";
  import PlayingCard from "./PlayingCard.svelte";

  interface Props {
    /**
     * Another player's hand: a number of face-down cards, or the faces when they are shown.
     * The viewer's own hand, played from, is MyHand.
     */
    cards: CardModel[] | number;
    /** Card width: px, or a CSS length (the table sizes cards from its room). */
    width: Length;
    /** Fan the cards out; otherwise they sit closed. */
    open?: boolean;
    label?: string;
  }

  let { cards, width, open = false, label }: Props = $props();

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
      <div
        class="slot absolute top-0"
        style="left: calc({pos.x} * var(--w)); transform: translateY(calc({pos.lift +
          0.12} * var(--w))) rotate({pos.rotate}deg); z-index: {i}"
      >
        {#if card}
          <div
            class="relative block"
            role="img"
            aria-label={cardName(card.number, card.suit as Suit)}
          >
            <PlayingCard
              number={card.number}
              suit={card.suit as Suit}
              class="shadow-lg"
              style="width: var(--w)"
            />
          </div>
        {:else}
          <PlayingCard faceDown class="shadow-md" style="width: var(--w)" />
        {/if}
      </div>
    {/each}
  </div>
{:else}
  <!-- No cards left (the end of the hand): keep the hand's height, so the table doesn't move. -->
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
  @media (prefers-reduced-motion: reduce) {
    .hand,
    .slot {
      transition: none;
    }
  }
</style>
