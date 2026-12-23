<script lang="ts">
  import { i18n } from "$lib/i18n.svelte";
  import type { Text } from "$lib/learn/course";
  import CardFace from "./Card.svelte";
  import Meld from "./Meld.svelte";
  import type { Card } from "./types";

  // What canasta's lessons draw: cards in a row, or juegos as they lie on the table, each with
  // its caption.
  let { rows }: { rows: { caption?: Text; cards?: Card[]; melds?: Card[][] }[] } = $props();
  const numberOf = (cards: Card[]) =>
    cards.find((c) => c.suit !== "joker" && c.number !== 2)!.number;
</script>

<div class="flex flex-col items-center gap-3">
  {#each rows as row, i (i)}
    <div class="flex flex-col items-center gap-1">
      {#if row.caption}
        <span class="text-xs font-semibold text-emerald-50/80">{row.caption[i18n.locale]}</span>
      {/if}
      {#if row.melds}
        <div class="flex flex-wrap justify-center gap-3">
          {#each row.melds as cards, j (j)}
            <Meld number={numberOf(cards)} {cards} width={54} />
          {/each}
        </div>
      {:else}
        <div class="flex flex-wrap justify-center gap-1">
          {#each row.cards ?? [] as card, j (j)}
            <CardFace {card} class="w-11 sm:w-14" />
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>
