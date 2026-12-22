<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import PokerCard from "./PokerCard.svelte";
  import { cardKey, type Card } from "./types";

  // What the lessons draw: rows of cards, each with its caption.
  let {
    rows,
    small = false,
  }: {
    rows: { caption?: Text; cards: Card[] }[];
    /** Beside others, as an option. */
    small?: boolean;
  } = $props();
</script>

<div class="flex w-full flex-col items-center gap-3">
  {#each rows as { caption, cards }, r (r)}
    <div class="text-center">
      {#if caption}
        <p class="mb-1.5 text-sm font-semibold opacity-80">{caption[i18n.locale]}</p>
      {/if}
      <div class="flex justify-center {small ? 'gap-1' : 'gap-1.5'}">
        {#each cards as c (cardKey(c))}
          <PokerCard {...c} class={small ? "w-10" : "w-12 sm:w-14"} />
        {/each}
      </div>
    </div>
  {/each}
</div>
