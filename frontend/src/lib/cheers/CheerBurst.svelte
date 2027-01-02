<script lang="ts">
  import type { Cheer } from "./cheer.svelte";
  import { drawing, sparks } from "./burst";
  import { showMs } from "./words";

  // A word that lands on the table after a great play: a sticker printed like the hub's
  // matchbox labels, slammed down so that matches and sparks jump, and burnt away from below
  // when it goes. Its parts come one by one: the letters, the matches, and then the fire. The
  // classes in the drawing say what each is (tools/cheers/drawings.py). Flat inks, as printed: no glow, no rays, no gradients. Only a picture: it takes
  // no clicks and screen readers skip it. The greater the play, the bigger it all is.
  let { cheer, pace, onDone }: { cheer: Cheer; pace: number; onDone: () => void } = $props();

  const ms = $derived(showMs(cheer.level, pace));
  const flying = $derived(sparks(cheer.level, cheer.key));

  $effect(() => {
    const timer = setTimeout(onDone, ms);
    return () => clearTimeout(timer);
  });

  /** The flames flicker by themselves, which the style sheet can't stop. */
  function still(art: HTMLElement) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      art.querySelector("svg")?.pauseAnimations();
  }
</script>

{#await drawing(cheer.word) then drawn}
  {#if drawn}
    <div
      class="cheer level-{cheer.level}"
      style="--show: {ms}ms; --ratio: {drawn.ratio}"
      data-testid="cheer"
      data-word={cheer.word}
      aria-hidden="true"
    >
      <div class="stage">
        {#each flying as s, i (i)}
          <div
            class="fly"
            style="--x: {s.x}; --y: {s.y}; --from: {s.angle}deg; --turn: {s.match
              ? s.turn
              : 0}deg; --size: {s.size}; --wait: {s.wait}ms"
          >
            {#if s.match}
              <svg viewBox="-12 -26 24 70">
                <g class="under">
                  <rect x="-2.5" y="0" width="5" height="38" />
                  <path d="M0 -20C-9 -8 -7 4 0 6C7 4 9 -8 0 -20Z" />
                </g>
                <rect class="wood" x="-2.5" y="0" width="5" height="38" />
                <path class="flame" d="M0 -20C-9 -8 -7 4 0 6C7 4 9 -8 0 -20Z" />
                <ellipse class="head" rx="3.4" ry="4.6" cy="1" />
              </svg>
            {:else}
              <svg viewBox="-12 -35 24 70">
                <path class="under" d="M0 -16V14" />
                <path class="spark" d="M0 -16V14" />
              </svg>
            {/if}
          </div>
        {/each}
        <div class="slam">
          <div class="print">
            <svg class="ember" viewBox={drawn.box}><use href="#{drawn.paper}" /></svg>
            <!-- Our own file, drawn by our own tool. -->
            <div class="burn" use:still>{@html drawn.svg}</div>
          </div>
        </div>
      </div>
    </div>
  {/if}
{/await}

<style>
  .cheer {
    --red: #e04a24;
    --orange: #f0852a;
    --yellow: #f2b233;
    --cream: #f3e4c6;
    --ink: #1f1d1a;
    --most: 23rem;
    --wide: calc(62 * var(--cheer-vw, 1vw));
    /* `--cheer-vw` and `--cheer-vh`: the window's measures, or a smaller one's (lib/dev/Frame).
       As wide as the level says, and never wider than the screen or workshop than half of it. */
    --width: min(var(--most), var(--wide), 46 * var(--cheer-vh, 1vh) * var(--ratio));
    position: fixed;
    inset: 0;
    z-index: 58;
    display: grid;
    place-items: center;
    overflow: hidden;
    pointer-events: none;
    padding-bottom: calc(12 * var(--cheer-vh, 1vh));
    font-size: calc(var(--width) / 5);
    user-select: none;
  }
  .level-2 {
    --most: 30rem;
    --wide: calc(78 * var(--cheer-vw, 1vw));
  }
  .level-3 {
    --most: 38rem;
    --wide: calc(92 * var(--cheer-vw, 1vw));
  }

  /* A point in the middle: everything is centred on it, whatever its size. */
  .stage {
    display: grid;
    grid-template: 0 / 0;
    place-items: center;
  }
  .stage > * {
    grid-area: 1 / 1;
  }
  .slam {
    filter: drop-shadow(0 0.08em 0 rgb(0 0 0 / 0.35));
    animation: slam 0.42s cubic-bezier(0.5, 0, 0.7, 1) both;
  }
  /* The flicker of a drawing made again and again, a few times a second. */
  .print {
    position: relative;
    width: var(--width);
    aspect-ratio: var(--ratio);
    animation: print 0.42s steps(1) 0.42s infinite;
  }
  .ember,
  .burn > :global(svg) {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  /* The parts, in the drawing's own pixels, each after the one before it (--i). */
  .burn :global(:is(.letter, .match)) {
    transform-box: fill-box;
    transform-origin: 50% 90%;
    animation: pop 0.32s cubic-bezier(0.3, 1.6, 0.5, 1) calc(0.2s + var(--i) * 0.05s) both;
  }
  .burn :global(.match) {
    animation-delay: calc(0.3s + var(--i) * 0.1s);
  }
  .burn :global(.flame) {
    animation: light 0.3s cubic-bezier(0.3, 1.5, 0.5, 1) calc(0.55s + var(--i) * 0.16s) both;
  }
  /* It comes the way its tail says. */
  .burn :global(.ball) {
    animation: strike 0.36s cubic-bezier(0.5, 0, 0.9, 0.7) 0.42s both;
  }
  .burn :global(.spark) {
    animation: spark 0.72s steps(6) calc(0.7s + var(--i) * 0.03s) infinite both;
  }
  .burn :global(.brush) {
    stroke-dasharray: 1;
    animation: brush 0.5s ease-out 0.85s both;
  }

  /* It burns from below: what is left ends in flames, moved up over the sticker, and the fire is
     the same shape in flat orange, a little behind. */
  .burn,
  .ember {
    --edge: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 240' preserveAspectRatio='none'%3E%3Cpath d='M0 0H100V115Q99.3 112.0 97.1 102.2Q94.8 111.0 93 116.0Q92.3 112.0 89.9 102.5Q87.8 111.0 86 116.0Q85.2 112.0 83.1 104.1Q80.0 111.0 78 116.0Q77.3 112.0 73.9 106.7Q72.8 111.0 71 116.0Q70.2 112.0 66.7 102.9Q65.0 111.0 63 116.0Q62.4 112.0 60.1 103.3Q58.5 111.0 57 116.0Q56.1 112.0 53.5 102.2Q50.2 111.0 48 116.0Q47.4 112.0 45.6 107.5Q43.5 111.0 42 116.0Q41.1 112.0 37.0 106.7Q35.2 111.0 33 116.0Q32.4 112.0 29.7 102.8Q28.5 111.0 27 116.0Q26.3 112.0 24.0 105.6Q21.8 111.0 20 116.0Q19.2 112.0 15.7 107.1Q14.0 111.0 12 116.0Q11.5 112.0 9.1 102.1Q8.2 111.0 7 116.0Q6.3 112.0 3.5 105.9Q1.8 111.0 0 116.0Z'/%3E%3C/svg%3E");
    /* No mask before it burns: a part may come from outside the sticker. */
    animation: burn calc(var(--show) * 0.2) ease-in calc(var(--show) * 0.77) forwards;
  }
  .burn {
    position: relative; /* over the ember */
    height: 100%;
  }
  .ember {
    position: absolute;
    inset: 0;
    fill: var(--orange);
    animation-delay: calc(var(--show) * 0.785);
  }

  .fly {
    width: 0.4em;
    height: 1.15em;
    scale: var(--size);
    animation: fly 0.95s cubic-bezier(0.12, 0.7, 0.4, 1) calc(0.2s + var(--wait)) both;
  }
  .fly svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
  }
  .fly :is(rect, path, ellipse) {
    stroke: var(--ink);
    stroke-width: 1.8;
    stroke-linejoin: round;
    stroke-linecap: round;
  }
  .fly .under,
  .fly .under * {
    fill: none;
    stroke: var(--cream);
    stroke-width: 9;
  }
  .wood {
    fill: #e9bb6c;
  }
  .flame {
    fill: var(--orange);
  }
  .head {
    fill: #b3261a;
  }
  .fly .spark {
    fill: none;
    stroke: var(--red);
    stroke-width: 4.5;
  }

  @keyframes slam {
    from {
      transform: scale(2.6) rotate(-14deg);
      opacity: 0;
    }
    45% {
      opacity: 1;
    }
    55% {
      transform: scale(0.93) rotate(2deg);
    }
    78% {
      transform: scale(1.04) rotate(-1deg);
    }
  }
  @keyframes print {
    0% {
      transform: none;
    }
    33% {
      transform: rotate(0.7deg) scale(1.006);
    }
    66% {
      transform: rotate(-0.6deg) translateY(0.4%);
    }
  }
  @keyframes burn {
    from {
      mask: var(--edge) 0 0 / 100% 240% no-repeat;
    }
    to {
      mask: var(--edge) 0 100% / 100% 240% no-repeat;
    }
  }
  @keyframes pop {
    from {
      transform: scale(0);
    }
  }
  @keyframes light {
    from {
      transform: scale(0.3, 0);
    }
  }
  @keyframes strike {
    from {
      transform: translate(620px, -520px) scale(2.4);
      visibility: hidden;
    }
  }
  @keyframes spark {
    from {
      transform: translate(calc(var(--x) * -1), calc(var(--y) * -1));
      opacity: 0;
    }
    20%,
    70% {
      opacity: 1;
    }
    to {
      transform: translate(calc(var(--x) * 0.5), calc(var(--y) * 0.5));
      opacity: 0;
    }
  }
  @keyframes brush {
    from {
      stroke-dashoffset: 1;
    }
  }
  @keyframes fly {
    from {
      transform: rotate(var(--from)) scale(0.3);
      opacity: 0;
    }
    12%,
    72% {
      opacity: 1;
    }
    to {
      transform: translate(calc(var(--x) * 1em), calc(var(--y) * 1em + 0.5em))
        rotate(calc(var(--from) + var(--turn))) scale(0.75);
      opacity: 0;
    }
  }
  @keyframes fade {
    0%,
    100% {
      opacity: 0;
    }
    15%,
    80% {
      opacity: 1;
    }
  }

  /* Without motion the word comes and goes, and that is all. */
  @media (prefers-reduced-motion: reduce) {
    .stage {
      animation: fade var(--show) linear both;
    }
    .stage :global(*) {
      animation: none !important;
    }
    .fly,
    .ember {
      display: none;
    }
  }
</style>
