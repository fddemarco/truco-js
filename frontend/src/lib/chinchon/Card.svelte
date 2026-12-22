<script lang="ts">
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import type { Suit } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { isComodin, type Card } from "./types";

  // A chinchón card face: a Spanish card, or one of the two comodines. `wild` stars a plain
  // card that plays as the comodín (conga's as de oros).
  let {
    card,
    wild = false,
    class: className = "",
    style,
  }: { card: Card; wild?: boolean; class?: string; style?: string } = $props();
</script>

{#if isComodin(card)}
  <PlayingCard comodin={card.number === 2 ? 2 : 1} class={className} {style} />
{:else if wild}
  <span class="relative block {className}" {style}>
    <PlayingCard number={card.number} suit={card.suit as Suit} class="w-full" />
    <!-- low on the card, so the as still reads as the as -->
    <svg
      viewBox="0 0 24 24"
      class="absolute bottom-[7%] left-1/2 w-[44%] -translate-x-1/2"
      role="img"
      aria-label={t("chinchon.wild")}
      data-testid="wild"
    >
      <circle cx="12" cy="12" r="11" fill="#5b21b6" stroke="#fde68a" stroke-width="1.5" />
      <path
        d="M12 4.8l2.1 4.7 5.1.5-3.9 3.4 1.2 5L12 15.8l-4.5 2.6 1.2-5L4.8 10l5.1-.5z"
        fill="#fcd34d"
      />
    </svg>
  </span>
{:else}
  <PlayingCard number={card.number} suit={card.suit as Suit} class={className} {style} />
{/if}
