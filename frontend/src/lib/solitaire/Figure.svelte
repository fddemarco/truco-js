<script lang="ts">
  import type { Suit } from "$lib/cards";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { i18n } from "$lib/i18n.svelte";
  import type { Card, Text } from "$lib/learn/course";

  // What the guide draws: columns as on the table, each card over most of the one before it, the
  // face-down ones first; `lit` rings the cards the example is about.
  let { columns }: { columns: { caption?: Text; down?: number; up: Card[]; lit?: number[] }[] } =
    $props();

  // How much of the card above each one covers, as margins of the column's width.
  const DOWN = "-128%";
  const UP = "-105%";
</script>

<div class="flex items-start justify-center gap-4">
  {#each columns as { caption, down = 0, up, lit = [] }, c (c)}
    <div class="flex w-14 flex-col items-center">
      {#if caption}
        <p class="mb-1 text-center text-xs font-semibold whitespace-nowrap text-amber-100/80">
          {caption[i18n.locale]}
        </p>
      {/if}
      {#each { length: down } as _, i (i)}
        <div class="w-full" style={i ? `margin-top: ${DOWN}` : ""}>
          <PlayingCard faceDown class="block w-full" />
        </div>
      {/each}
      {#each up as card, i (i)}
        <div
          class="w-full rounded-md {lit.includes(i) ? 'ring-3 ring-amber-400' : ''}"
          style={i ? `margin-top: ${UP}` : down ? `margin-top: ${DOWN}` : ""}
        >
          <PlayingCard number={card.number} suit={card.suit as Suit} class="block w-full" />
        </div>
      {/each}
      {#if !down && !up.length}
        <div class="aspect-[2/3] w-full rounded-md border-2 border-dashed border-white/40"></div>
      {/if}
    </div>
  {/each}
</div>
