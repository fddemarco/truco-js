<script lang="ts">
  import EnglishCard from "$lib/components/EnglishCard.svelte";
  import type { EnglishSuit } from "$lib/englishCards";
  import { isJoker } from "./rules";
  import type { Card } from "./types";

  // A canasta card face: an English card, or one of the jokers.
  let {
    card,
    class: className = "",
    style,
  }: { card: Card; class?: string; style?: string } = $props();
</script>

{#if isJoker(card)}
  <EnglishCard joker={card.number === 2 ? "black" : "red"} class={className} {style} />
{:else}
  <EnglishCard number={card.number} suit={card.suit as EnglishSuit} class={className} {style} />
{/if}
