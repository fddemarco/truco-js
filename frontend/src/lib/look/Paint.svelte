<script lang="ts">
  import type { CardGame } from "./look.svelte";
  import { paint, PAINTS } from "./paint";

  // The arcade look's background, behind the page (routes/+layout.svelte). Where WebGL is
  // missing, and in the tests, the same colours lie still in a gradient.
  let { game }: { game: CardGame } = $props();

  const colours = $derived(PAINTS[game]);
  const still = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
</script>

<!-- A canvas keeps its first context: another game's paint takes a new one. -->
{#key game}
  <canvas
    class="paint"
    style="--light: {colours[0]}; --middle: {colours[1]}; --dark: {colours[2]}"
    aria-hidden="true"
    data-testid="paint"
    {@attach (canvas) => paint(canvas, colours, still()) ?? undefined}
  ></canvas>
{/key}

<style>
  .paint {
    position: fixed;
    inset: 0;
    z-index: -1;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
    pointer-events: none;
    background: radial-gradient(ellipse at 40% 35%, var(--light), var(--middle) 45%, var(--dark));
  }
</style>
