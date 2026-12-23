<script lang="ts">
  import Avatar from "$lib/components/Avatar.svelte";
  import EnglishCard from "$lib/components/EnglishCard.svelte";
  import { t } from "$lib/i18n.svelte";
  import Chips from "./Chips.svelte";
  import PokerCard from "./PokerCard.svelte";
  import { chips, didText, kindName } from "./text";
  import { asCard, cardKey, type PokerSeatView } from "./types";

  // A player at the table: their face, chips and cards (backs until they are shown), the
  // button, and what they last did on this street.
  let {
    seat,
    button,
    active,
    thinking,
    over,
    dims,
  }: {
    seat: PokerSeatView;
    button: boolean;
    active: boolean;
    thinking: boolean;
    /** The hand is over: what they won instead of what they did. */
    over: boolean;
    /** Whether a shown card is out of the winning five. */
    dims: (card: PokerSeatView["cards"][number]) => boolean;
  } = $props();

  const out = $derived(seat.place !== null && seat.place !== undefined && !seat.dealt);
  const did = $derived(over ? null : didText(seat));
</script>

<div
  class="flex w-[4.75rem] flex-col items-center rounded-xl px-1 pt-1 pb-0.5 transition sm:w-28 {active
    ? 'bg-amber-300/25 ring-2 ring-amber-300'
    : over && seat.won
      ? 'bg-amber-300/20 ring-2 ring-amber-200'
      : ''} {out ? 'opacity-45 grayscale' : ''}"
  data-testid="seat-{seat.seat}"
>
  <div class="relative {seat.folded && !out ? 'opacity-50 grayscale' : ''}">
    <Avatar character={seat.character} label={seat.name} class="w-11 sm:w-16" />
    {#if seat.dealt && !seat.folded}
      <div
        class="absolute bottom-0 flex {seat.cards.length
          ? 'left-1/2 -translate-x-1/2'
          : '-right-5 sm:-right-7'}"
        data-testid="cards-{seat.seat}"
      >
        {#if seat.cards.length}
          {#each seat.cards as c (cardKey(c))}
            <PokerCard {...asCard(c)} dim={dims(c)} class="shown w-9 shadow-md sm:w-12" />
          {/each}
        {:else}
          <EnglishCard faceDown class="w-4 -rotate-6 shadow sm:w-6" />
          <EnglishCard faceDown class="-ml-2 w-4 rotate-6 shadow sm:-ml-3 sm:w-6" />
        {/if}
      </div>
    {/if}
    {#if button}
      <span
        class="absolute -bottom-0.5 {seat.cards.length
          ? '-left-7'
          : '-left-2'} flex h-5 w-5 items-center justify-center rounded-full bg-amber-50 text-[0.65rem] font-black text-slate-900 shadow ring-1 ring-slate-900/40"
        title={t("poker.button")}
        aria-label={t("poker.button")}>D</span
      >
    {/if}
  </div>
  {#if over && seat.won}
    <span
      class="absolute -top-4 z-10 rounded-full bg-amber-300 px-2 text-xs font-black whitespace-nowrap text-amber-950 shadow"
      >+{chips(seat.won)}</span
    >
  {:else if did}
    <span
      class="absolute -top-2 z-10 rounded-full px-2 text-[0.7rem] font-bold whitespace-nowrap shadow {seat.all_in
        ? 'bg-rose-200 text-rose-950'
        : 'bg-amber-50 text-amber-950'}"
      data-testid="did-{seat.seat}">{did}</span
    >
  {/if}
  <span class="max-w-full truncate text-xs leading-tight font-semibold"
    >{seat.name}{#if thinking}<span class="animate-pulse">&nbsp;…</span>{/if}</span
  >
  {#if out}
    <span class="text-xs text-amber-100/80">{t("poker.place", { n: seat.place! })}</span>
  {:else if over && seat.made}
    <span class="text-center text-[0.7rem] leading-tight text-amber-200"
      >{kindName(seat.made.kind)}</span
    >
  {:else}
    <Chips n={seat.chips} class="text-xs leading-tight text-amber-100" />
  {/if}
</div>

<style>
  :global(.shown) {
    animation: turn-up calc(0.4s / var(--pace, 1)) ease-out;
  }
  @keyframes turn-up {
    from {
      transform: rotateY(90deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :global(.shown) {
      animation: none;
    }
  }
</style>
