<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import type { Cheer } from "./cheer.svelte";
  import { sparks, sticker } from "./burst";
  import { showMs } from "./words";

  // A word that lands on the table after a great play: a sticker painted like the hub's
  // matchbox labels, slammed down so that matches and sparks jump, and burnt away from below
  // when it goes. Flat inks, as printed: no glow, no rays, no gradients. Only a picture: it takes
  // no clicks and screen readers skip it. The greater the play, the bigger it all is.
  let { cheer, pace, onDone }: { cheer: Cheer; pace: number; onDone: () => void } = $props();

  const ms = $derived(showMs(cheer.level, pace));
  const picture = $derived(sticker(cheer.word));
  const flying = $derived(sparks(cheer.level, cheer.key));

  $effect(() => {
    const timer = setTimeout(onDone, ms);
    return () => clearTimeout(timer);
  });

  const LAYERS = ["paper", "ink", "fill"] as const;
</script>

<div
  class="cheer level-{cheer.level}"
  style="--show: {ms}ms; --ratio: {picture.ratio}"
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
        {#if picture.src}
          <div class="ember" style="--sticker: url({picture.src})"></div>
          <img class="burn" src={picture.src} alt="" />
        {:else}
          <!-- Until it is painted: the same inks on the app's lettering. -->
          <div class="word burn" style="--letters: {cheer.word.length}">
            {#each LAYERS as layer (layer)}
              <span class={layer}>{cheer.word}</span>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .cheer {
    --red: #e04a24;
    --orange: #f0852a;
    --yellow: #f2b233;
    --cream: #f3e4c6;
    --ink: #1f1d1a;
    --most: 23rem;
    --wide: 62vw;
    /* As wide as the level says, and never wider than the screen or taller than half of it. */
    --width: min(var(--most), var(--wide), 46vh * var(--ratio));
    position: fixed;
    inset: 0;
    z-index: 58;
    display: grid;
    place-items: center;
    overflow: hidden;
    pointer-events: none;
    padding-bottom: 12vh;
    font-size: calc(var(--width) / 5);
    user-select: none;
  }
  .level-2 {
    --most: 30rem;
    --wide: 78vw;
  }
  .level-3 {
    --most: 38rem;
    --wide: 92vw;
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
  img {
    display: block;
    width: 100%;
    height: 100%;
  }

  /* It burns from below: what is left ends in flames, moved up over the sticker, and the fire is
     the same shape in flat orange, a little behind. */
  .burn,
  .ember {
    --edge: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 240' preserveAspectRatio='none'%3E%3Cpath d='M0 0H100V115Q99.3 112.0 97.1 102.2Q94.8 111.0 93 116.0Q92.3 112.0 89.9 102.5Q87.8 111.0 86 116.0Q85.2 112.0 83.1 104.1Q80.0 111.0 78 116.0Q77.3 112.0 73.9 106.7Q72.8 111.0 71 116.0Q70.2 112.0 66.7 102.9Q65.0 111.0 63 116.0Q62.4 112.0 60.1 103.3Q58.5 111.0 57 116.0Q56.1 112.0 53.5 102.2Q50.2 111.0 48 116.0Q47.4 112.0 45.6 107.5Q43.5 111.0 42 116.0Q41.1 112.0 37.0 106.7Q35.2 111.0 33 116.0Q32.4 112.0 29.7 102.8Q28.5 111.0 27 116.0Q26.3 112.0 24.0 105.6Q21.8 111.0 20 116.0Q19.2 112.0 15.7 107.1Q14.0 111.0 12 116.0Q11.5 112.0 9.1 102.1Q8.2 111.0 7 116.0Q6.3 112.0 3.5 105.9Q1.8 111.0 0 116.0Z'/%3E%3C/svg%3E");
    mask: var(--edge) 0 0 / 100% 240% no-repeat;
    animation: burn calc(var(--show) * 0.2) ease-in calc(var(--show) * 0.77) both;
  }
  .ember {
    position: absolute;
    inset: 0;
    background: linear-gradient(var(--orange), var(--orange));
    mask:
      var(--edge) 0 0 / 100% 240% no-repeat,
      var(--sticker) 0 0 / 100% 100% no-repeat;
    mask-composite: intersect;
    animation-delay: calc(var(--show) * 0.785);
  }

  .word {
    display: grid;
    height: 100%;
    place-items: center;
    font:
      400 calc(var(--width) / (var(--letters) * 0.5 + 0.4)) / 1 "Ranchers",
      "Arial Black",
      sans-serif;
    rotate: -7deg;
    transform: skewX(-8deg);
  }
  .word span {
    grid-area: 1 / 1;
    stroke-linejoin: round;
  }
  .paper {
    color: var(--cream);
    -webkit-text-stroke: 0.36em var(--cream);
  }
  .ink {
    color: var(--ink);
    -webkit-text-stroke: 0.15em var(--ink);
  }
  .fill {
    color: var(--red);
    text-shadow: -0.02em -0.02em 0 var(--yellow);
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
    to {
      mask-position:
        0 100%,
        0 0;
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
    .stage * {
      animation: none;
    }
    .fly,
    .ember {
      display: none;
    }
  }
</style>
