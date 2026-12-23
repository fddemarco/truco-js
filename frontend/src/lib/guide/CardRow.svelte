<script lang="ts">
  import type { Suit } from "$lib/cards";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { i18n } from "$lib/i18n.svelte";
  import type { Row } from "./guide";

  // A row of cards in an example, always on one line: the cards shrink to fit a phone.
  let { row }: { row: Row } = $props();
</script>

<div class="space-y-1">
  {#if row.caption}
    <p class="text-center text-xs font-semibold text-amber-100/80">{row.caption[i18n.locale]}</p>
  {/if}
  <div class="flex justify-center gap-2" data-testid="guide-cards">
    {#each row.cards as c, i (i)}
      {@const lit = row.lit?.includes(i)}
      <span class="flex max-w-13 min-w-0 flex-1 flex-col items-center gap-1" data-lit={lit}>
        <span
          class="block w-full rounded-md {lit
            ? 'ring-2 ring-amber-400'
            : row.lit
              ? 'opacity-55'
              : ''}"
        >
          {#if c.suit === "comodin"}
            <PlayingCard comodin={c.number === 2 ? 2 : 1} class="block w-full" />
          {:else}
            <PlayingCard number={c.number} suit={c.suit as Suit} class="block w-full" />
          {/if}
        </span>
        {#if row.notes}
          <span class="text-xs font-bold text-amber-100 tabular-nums">{row.notes[i]}</span>
        {/if}
      </span>
    {/each}
  </div>
</div>
