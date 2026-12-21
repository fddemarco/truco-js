<script lang="ts">
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import type { Suit } from "$lib/cards";
  import { isComodin, type Card } from "./types";

  // A chinchón card face: a Spanish card, or one of the two comodines.
  let {
    card,
    class: className = "",
    style,
  }: { card: Card; class?: string; style?: string } = $props();
</script>

{#if isComodin(card)}
  <PlayingCard comodin={card.number === 2 ? 2 : 1} class={className} {style} />
{:else}
  <PlayingCard number={card.number} suit={card.suit as Suit} class={className} {style} />
{/if}
