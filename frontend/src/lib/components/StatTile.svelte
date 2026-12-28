<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Suit } from "$lib/cards";
  import PlayingCard from "./PlayingCard.svelte";

  interface Props {
    /** Names the tile's tooltip and test id: one of each per page. */
    id: string;
    /** The medallion, ui/stats/<medal>.svg. */
    medal: string;
    title: string;
    /** The full sentence, in the tooltip. */
    text: string;
    /** Whose face goes on the medallion; none in a player's own summary. */
    face?: string;
    value?: number | string | null;
    cards?: { number: number; suit: string }[];
    /** Its place in the list: the tiles come in one after another. */
    index: number;
    /** A line under the title: who, or what the number is made of. */
    children?: Snippet;
  }

  let { id, medal, title, text, face, value, cards = [], index, children }: Props = $props();
</script>

<!-- focusable so the keyboard reaches the sentence in its tooltip, which is as wide as its
     tile: a wider one stuck out of the panel and gave it a sideways scrollbar -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<li
  class="fact group relative flex flex-col items-center gap-1 rounded-2xl bg-black/25 px-2 pt-2 pb-2 sm:pt-3 text-center ring-1 ring-amber-200/15 outline-none hover:bg-black/35 hover:ring-amber-300/50 focus-visible:ring-2 focus-visible:ring-amber-300"
  style="--i: {index}"
  tabindex="0"
  aria-describedby={id}
  data-testid={id}
>
  <div class="relative">
    <img src="/ui/stats/{medal}.svg" alt="" class="medal h-11 w-11 sm:h-14 sm:w-14" />
    {#if face}
      <img
        src={face}
        alt=""
        class="absolute -right-3 -bottom-1 h-7 w-7 rounded-full sm:h-8 sm:w-8 bg-amber-950 object-cover ring-2 ring-amber-300"
      />
    {/if}
  </div>
  <span class="text-[0.65rem] font-bold tracking-wider text-amber-200/80 uppercase">{title}</span>
  {@render children?.()}
  <!-- side by side, so a tile with both is as tall as one with only the cards -->
  <span class="flex items-center gap-2">
    {#if value != null}
      <span class="font-mono text-2xl leading-none font-black text-amber-300">{value}</span>
    {/if}
    {#if cards.length}
      <span class="flex gap-0.5" aria-hidden="true">
        {#each cards as c (`${c.number}-${c.suit}`)}
          <PlayingCard number={c.number} suit={c.suit as Suit} class="w-6" />
        {/each}
      </span>
    {/if}
  </span>
  <span
    {id}
    role="tooltip"
    class="tip pointer-events-none absolute inset-x-0 z-10 rounded-lg bg-slate-950/95 px-3 py-2 text-xs leading-snug font-medium text-amber-50 opacity-0 shadow-xl ring-1 ring-amber-200/30 group-hover:opacity-100 group-focus-visible:opacity-100"
    >{text}</span
  >
</li>

<style>
  .fact {
    animation: rise 0.4s ease-out calc(0.8s + var(--i) * 120ms) both;
  }
  .fact:hover,
  .fact:focus-visible {
    z-index: 1; /* its tooltip goes over the tiles after it */
  }
  /* Over the tile, but under it in the first row (2 tiles on a phone, 3 on a computer), where
     the list's edge would cut it. */
  .tip {
    bottom: calc(100% + 0.5rem);
  }
  .fact:nth-child(-n + 2) .tip {
    top: calc(100% + 0.5rem);
    bottom: auto;
  }
  @media (min-width: 40rem) {
    .fact:nth-child(3) .tip {
      top: calc(100% + 0.5rem);
      bottom: auto;
    }
  }
  .medal {
    filter: drop-shadow(0 3px 6px rgb(0 0 0 / 0.5));
    transition: transform 0.2s ease-out;
  }
  .fact:hover .medal,
  .fact:focus-visible .medal {
    transform: scale(1.08) rotate(-4deg);
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(16px) scale(0.96);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fact {
      animation: none;
    }
  }
</style>
