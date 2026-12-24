<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import PlayingCard from "$lib/components/PlayingCard.svelte";
  import { cardText } from "./text";
  import { suitOf, type Card } from "./types";

  // A casita: the pile someone took, under a roof that says how many cards it has. Only the top
  // card shows (R5.2); the pile gets thicker as it grows. Without cards, the empty lot.
  let {
    top,
    count,
    owner,
    width,
  }: {
    top: Card | null;
    count: number;
    /** Whose it is, for screen readers. */
    owner: string;
    /** The card's width, any CSS length. */
    width: string;
  } = $props();

  // An edge of the pile in sight for every three cards, up to eight.
  const edges = $derived(Math.min(8, Math.floor((count - 1) / 3) + (count > 1 ? 1 : 0)));
  const pile = $derived(
    Array.from({ length: edges }, (_, i) => {
      const at = (i + 1) * 1.5;
      return `${at}px ${at}px 0 ${i % 2 ? "#f6eedb" : "#a8957a"}`;
    }).join(", ") || "none",
  );
  const label = $derived(
    top
      ? t("casita.house", { name: owner, n: count, card: cardText(top) })
      : t("casita.noHouse", { name: owner }),
  );
</script>

<span class="house" class:empty={!top} style="--w: {width}" role="img" aria-label={label}>
  <svg viewBox="0 0 120 46" class="roof" aria-hidden="true">
    <path class="chimney" d="M86 4h13v26H86z" />
    <path class="tiles" d="M60 3 117 43H3z" />
    <path class="rows" d="M41 17h38M26 28h20M74 28h20" />
    <text x="60" y="38" text-anchor="middle">{count}</text>
  </svg>
  {#if top}
    <span class="pile" style="box-shadow: {pile}" aria-hidden="true">
      <PlayingCard number={top.number} suit={suitOf(top)} class="block w-full" />
    </span>
  {:else}
    <span class="lot" aria-hidden="true"></span>
  {/if}
</span>

<style>
  .house {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    width: calc(var(--w) * 1.3);
  }
  .roof {
    width: 100%;
    margin-bottom: calc(var(--w) * -0.06);
    position: relative;
    z-index: 1;
    filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.45));
  }
  .tiles {
    fill: #b4532f;
    stroke: #7c3218;
    stroke-width: 2.5;
    stroke-linejoin: round;
  }
  .chimney {
    fill: #8d6a4f;
    stroke: #54392a;
    stroke-width: 2;
  }
  .rows {
    stroke: #d88a63;
    stroke-width: 2;
    stroke-dasharray: 7 4;
    fill: none;
  }
  text {
    font-size: 23px;
    font-weight: 900;
    fill: #fff7e6;
    paint-order: stroke;
    stroke: #7c3218;
    stroke-width: 4px;
    font-variant-numeric: tabular-nums;
  }
  .pile,
  .lot {
    width: var(--w);
    border-radius: calc(var(--w) * 0.07);
  }
  .lot {
    aspect-ratio: 2 / 3;
    border: 2px dashed color-mix(in srgb, var(--table-line) 35%, transparent);
  }
  .empty .roof {
    opacity: 0.35;
    filter: grayscale(0.8);
  }
</style>
