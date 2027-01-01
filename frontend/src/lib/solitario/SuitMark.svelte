<script lang="ts">
  import type { Suit } from "$lib/cards";

  // A suit at a glance, as the colours and shapes of the Uno cards: its outline alone, in one
  // flat colour. Each shape is told apart without its colour too. Sized by its class.
  let { suit, class: className = "" }: { suit: Suit; class?: string } = $props();

  const MARKS: Record<Suit, { color: string; path: string }> = {
    espada: {
      color: "#1d4fb8",
      path: "M12 0l3.5 4v10H21v4h-7v2.5a2.5 2.5 0 1 1-4 0V18H3v-4h5.5V4z",
    },
    basto: {
      color: "#1b7f37",
      path: "M12 .5c3.6 0 5.5 2.6 5.2 6L21 5.5l1 3-5.2 2.4L15 19h1.5v4.5h-9V19H9l-1.2-5.5L2.5 12l.8-3 3.8.7-.3-3.2C6.5 3.1 8.4 .5 12 .5z",
    },
    oro: {
      color: "#d08a00",
      path: "M12 1a11 11 0 1 1 0 22a11 11 0 1 1 0-22zm0 7a4 4 0 1 0 0 8a4 4 0 1 0 0-8z",
    },
    copa: {
      color: "#c4161c",
      path: "M2.5 1h19v5c0 5-3 8.5-7 9.5V19h4.5v4H5v-4h4.5v-3.5c-4-1-7-4.5-7-9.5z",
    },
  };
</script>

<svg viewBox="0 0 24 24" class={className} aria-hidden="true" data-suit={suit}>
  <path d={MARKS[suit].path} fill={MARKS[suit].color} fill-rule="evenodd" />
</svg>

<style>
  /* An edge of the card's paper, so the printed frame doesn't run into the shape. */
  svg {
    overflow: visible;
  }
  path {
    stroke: #f7f1e3;
    stroke-width: 3px;
    paint-order: stroke;
  }
</style>
