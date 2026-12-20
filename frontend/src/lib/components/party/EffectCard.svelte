<script lang="ts">
  import type { CardModel } from "$lib/api/client";
  import { cardName, type Suit } from "$lib/cards";
  import { t } from "$lib/i18n.svelte";
  import { cssLength, type Length } from "$lib/view";
  import PlayingCard from "../PlayingCard.svelte";
  import CardSmoke from "./CardSmoke.svelte";

  interface Props {
    card: CardModel;
    /** px, or a CSS length. */
    width: Length;
    class?: string;
  }

  let { card, width, class: cls = "shadow-lg" }: Props = $props();

  // A card in the viewer's own hand. A power touched it (Modo Fiesta): it smokes in the
  // power's colour, and a carta falsa wears the face the table sees in its corner.
  const face = $derived(card.shown_as ?? null);
  const w = $derived(cssLength(width));
</script>

<CardSmoke effect={card.effect}>
  <div class="relative">
    <PlayingCard number={card.number} suit={card.suit as Suit} class={cls} style="width: {w}" />
    {#if face}
      <span
        class="absolute -top-2 -left-2 -rotate-6 rounded-[6%/4%] shadow-[0_0_8px_rgba(0,0,0,0.6)] ring-2 ring-sky-300"
        title={t("party.shownAs", { card: cardName(face.number, face.suit as Suit) })}
        data-testid="shown-as"
      >
        <PlayingCard
          number={face.number}
          suit={face.suit as Suit}
          style="width: calc(0.42 * {w})"
        />
      </span>
    {/if}
  </div>
</CardSmoke>
