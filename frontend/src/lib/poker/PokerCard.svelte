<script lang="ts">
  import EnglishCard from "$lib/components/EnglishCard.svelte";
  import { englishIndex, isRed, type EnglishSuit } from "$lib/englishCards";

  // A card at the poker table. On a narrow card nobody can read the printed corner, so a big
  // number and suit go over it (docs/table-design.md, Layout): on the figures' and the aces'
  // corner, and instead of the pips of the others, which don't leave room for them. On the
  // smallest ones, a rival's, they are the whole card.
  let {
    number,
    suit,
    dim = false,
    class: cls = "",
  }: { number: number; suit: EnglishSuit; dim?: boolean; class?: string } = $props();

  const pips = $derived(number > 1 && number < 11);
  const SYMBOL = { spade: "♠", heart: "♥", diamond: "♦", club: "♣" };
</script>

<div class="poker-card relative transition {dim ? 'brightness-50' : ''} {cls}">
  <EnglishCard {number} {suit} class="w-full" />
  <span class="big" class:pips class:red={isRed(suit)} aria-hidden="true">
    <span class="corner"><b>{englishIndex(number)}</b><i>{SYMBOL[suit]}&#xFE0E;</i></span>
    {#if pips}<i class="pip">{SYMBOL[suit]}&#xFE0E;</i>{/if}
  </span>
</div>

<style>
  .poker-card {
    container-type: inline-size;
    aspect-ratio: 2 / 3;
  }
  .big {
    position: absolute;
    inset: 4cqw;
    display: none;
    color: #1b1917;
    line-height: 0.95;
    font-size: 42cqw;
    letter-spacing: -0.04em;
  }
  .big.red {
    color: #b3201d;
  }
  .big.pips {
    border-radius: 5cqw;
    background: #f4efe2;
  }
  .corner {
    position: absolute;
    top: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 38cqw;
    padding: 2cqw 3cqw 3cqw;
    border-radius: 5cqw 0 10cqw 0;
    background: #f4efe2;
  }
  b {
    font-weight: 900;
  }
  i {
    font-style: normal;
  }
  .corner i {
    font-size: 0.8em;
  }
  .pip {
    position: absolute;
    right: 5cqw;
    bottom: 3cqw;
    font-size: 62cqw;
  }
  @container (max-width: 80px) {
    .big {
      display: block;
    }
  }
  @container (max-width: 48px) {
    .corner {
      inset: 0;
      justify-content: center;
      border-radius: 5cqw;
      font-size: 62cqw;
    }
    .pip {
      display: none;
    }
  }
</style>
