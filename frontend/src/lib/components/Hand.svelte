<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName, type Suit } from "$lib/cards";
  import { cardKeys, fanLayout, fanWidth } from "$lib/game";
  import PlayingCard from "./PlayingCard.svelte";
  import EffectCard from "./party/EffectCard.svelte";

  interface Props {
    /**
     * Another player's hand: a number of face-down cards, or the faces when they are shown.
     * The viewer's own hand, played from, is MyHand.
     */
    cards: CardModel[] | number;
    /** Card width in px. */
    width: number;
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
  const height = $derived(width * 1.55);
</script>

{#if n > 0}
  <div
    class="hand relative"
    style="width: {fanWidth(n, spread) * width}px; height: {height + width * 0.25}px"
    role="group"
    aria-label={label}
    data-open={spread}
    data-testid="hand"
  >
    {#each layout as pos, i (keys ? keys[i] : i)}
      {@const card = faces?.[i]}
      <div
        class="slot absolute top-0"
        style="left: {pos.x * width}px; transform: translateY({pos.lift * width +
          width * 0.12}px) rotate({pos.rotate}deg); z-index: {i}"
      >
        {#if card}
          <div
            class="relative block"
            role="img"
            aria-label={cardName(card.number, card.suit as Suit)}
          >
            <EffectCard {card} {width} />
          </div>
        {:else}
          <PlayingCard faceDown class="shadow-md" style="width: {width}px" />
        {/if}
      </div>
    {/each}
  </div>
{:else}
  <!-- No cards left (the end of the mano): keep the hand's height, so the table doesn't move. -->
  <div style="height: {height + width * 0.25}px" aria-hidden="true" data-testid="empty-hand"></div>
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
