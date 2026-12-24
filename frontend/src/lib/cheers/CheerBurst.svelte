<script lang="ts">
  import "@fontsource/ranchers/latin-400.css";
  import type { Cheer } from "./cheer.svelte";
  import { letters, sparks } from "./burst";
  import { showMs } from "./words";

  // A word that bursts over the table after a great play: fat glossy letters that pop one after
  // the other, fire behind them and lit matches flying out. Only a picture: it takes no clicks
  // and screen readers skip it. The greater the play, the bigger it all is.
  let { cheer, pace, onDone }: { cheer: Cheer; pace: number; onDone: () => void } = $props();

  const ms = $derived(showMs(cheer.level, pace));
  const row = $derived(letters(cheer.word));
  const flying = $derived(sparks(cheer.level, cheer.key));

  $effect(() => {
    const timer = setTimeout(onDone, ms);
    return () => clearTimeout(timer);
  });

  const FLAME =
    "M50 150C12 150 0 118 12 88C18 72 30 66 28 42C44 52 48 66 46 78C58 58 60 30 50 0C82 24 100 66 92 104C88 134 76 150 50 150Z";
  /** The flames behind the word, side by side: their height and their own flicker. */
  const FLAMES = [0.7, 1, 0.82, 1.18, 0.9, 1.25, 0.86, 1.1, 0.75];
  const LAYERS = ["edge", "rim", "fill"] as const;
</script>

<div
  class="cheer level-{cheer.level} {cheer.word.toLowerCase()}"
  style="--show: {ms}ms; --letters: {cheer.word.length}"
  data-testid="cheer"
  data-word={cheer.word}
  aria-hidden="true"
>
  <div class="stage">
    <div class="glow"></div>
    <div class="rays"></div>
    {#if cheer.word === "Fireball"}
      <div class="ball"></div>
    {/if}
    {#if cheer.word === "Exhaust"}
      <div class="jet"></div>
      {#each [0, 1, 2, 3, 4] as i (i)}
        <div class="smoke" style="--i: {i}"></div>
      {/each}
    {/if}
    {#if cheer.level > 1}
      <div class="flames">
        {#each FLAMES as tall, i (i)}
          <svg viewBox="0 0 100 150" style="--tall: {tall}; --i: {i}">
            <path class="outer" d={FLAME} />
            <path class="inner" d={FLAME} transform="translate(25 66) scale(.5 .54)" />
          </svg>
        {/each}
      </div>
    {/if}
    {#each flying as s, i (i)}
      <div
        class="fly"
        style="--x: {s.x}; --y: {s.y}; --turn: {s.turn}deg; --size: {s.size}; --wait: {s.wait}ms"
      >
        {#if s.match}
          <svg viewBox="-9 -22 18 62">
            <rect x="-2" y="0" width="4" height="38" rx="1" fill="#f0c98d" />
            <path d="M0 -20C-9 -8 -7 4 0 6C7 4 9 -8 0 -20Z" fill="var(--flame)" />
            <ellipse rx="3.6" ry="5" cy="1" fill="#b3261a" />
          </svg>
        {:else}
          <i></i>
        {/if}
      </div>
    {/each}
    <div class="word">
      {#each LAYERS as layer (layer)}
        <div class="row {layer}">
          {#each row as l, i (i)}
            <span class="arc" style="--at: {l.at}; --i: {i}"><b>{l.char}</b></span>
          {/each}
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .cheer {
    --light: #fff3b0;
    --mid: #ff9a1f;
    --deep: #e2370b;
    --edge: #4a0d02;
    --flame: #ff8a1c;
    --core: #ffe27a;
    --most: 8rem;
    --wide: 62vw;
    position: fixed;
    inset: 0;
    z-index: 58;
    display: grid;
    place-items: center;
    overflow: hidden;
    pointer-events: none;
    padding-bottom: 12vh;
    /* As big as the level says, and never wider than the screen or taller than a third of it. */
    font:
      400 min(var(--most), calc(var(--wide) / (var(--letters) * 0.5 + 0.3)), 30vh) / 1 "Ranchers",
      "Arial Black",
      sans-serif;
    user-select: none;
  }
  .level-2 {
    --most: 10rem;
    --wide: 78vw;
  }
  .level-3 {
    --most: 12rem;
    --wide: 88vw;
  }
  .spicy {
    --light: #ffd0a8;
    --mid: #f5402c;
    --deep: #a80a1c;
    --edge: #3d0208;
    --flame: #ff5a36;
  }
  .hot {
    --light: #fff0a0;
    --mid: #ffa51f;
    --deep: #ef5a00;
  }
  .fire {
    --light: #fffbd0;
    --mid: #ffc21a;
    --deep: #f03a0a;
  }
  .fireball {
    --light: #fff6c4;
    --mid: #ff7a1a;
    --deep: #c81408;
  }
  .exhaust {
    --light: #eafcff;
    --mid: #35b6ff;
    --deep: #1c3fd6;
    --edge: #07103f;
    --flame: #2f8dff;
    --core: #d5f6ff;
  }
  .inferno {
    --light: #ffe98a;
    --mid: #ff4d12;
    --deep: #8f0410;
    --edge: #2b0004;
    --flame: #ff3b0a;
    --core: #ffc93a;
  }

  /* A point in the middle: everything is centred on it, whatever its size. */
  .stage {
    display: grid;
    grid-template: 0 / 0;
    place-items: center;
    animation: leave var(--show) ease-in both;
  }
  .stage > * {
    grid-area: 1 / 1;
  }
  .word {
    position: relative;
    display: grid;
    filter: drop-shadow(0 0.06em 0.05em rgb(0 0 0 / 0.45));
  }
  .row {
    grid-area: 1 / 1;
    display: flex;
    white-space: pre;
  }
  .arc {
    display: block;
    transform: translateY(calc(var(--at) * var(--at) * 0.22em)) rotate(calc(var(--at) * 9deg));
  }
  b {
    display: block;
    padding: 0.12em 0.02em 0.16em;
    font-weight: 400;
    transform-origin: 50% 85%;
    animation: pop 0.5s cubic-bezier(0.3, 1.5, 0.5, 1) calc(var(--i) * 45ms) both;
  }
  .edge b {
    color: var(--edge);
    -webkit-text-stroke: 0.3em var(--edge);
    paint-order: stroke fill;
  }
  .rim b {
    color: #fff6dc;
    -webkit-text-stroke: 0.16em #fff6dc;
  }
  .edge b,
  .rim b {
    stroke-linejoin: round;
  }
  /* The gloss: a light top with a hard edge, as on a sweet. */
  .fill b {
    color: transparent;
    background: linear-gradient(
      to bottom,
      var(--light) 14%,
      color-mix(in oklab, var(--light), var(--mid) 45%) 46%,
      var(--mid) 47%,
      var(--deep) 88%
    );
    background-clip: text;
  }

  .glow {
    width: calc(var(--letters) * 0.5em + 3em);
    height: 3.4em;
    border-radius: 50%;
    background: radial-gradient(
      closest-side,
      color-mix(in srgb, var(--mid), transparent 25%),
      transparent
    );
    animation: grow 0.45s ease-out both;
  }
  .rays {
    width: 6em;
    height: 6em;
    border-radius: 50%;
    background: repeating-conic-gradient(
      color-mix(in srgb, var(--core), transparent 45%) 0 7deg,
      transparent 9deg 22deg
    );
    mask: radial-gradient(closest-side, #000 25%, transparent 96%);
    animation:
      grow 0.5s ease-out both,
      spin 14s linear infinite;
  }
  .level-1 .rays {
    display: none;
  }

  .flames {
    display: flex;
    align-items: flex-end;
    width: calc(var(--letters) * 0.5em + 0.5em);
    height: 1.5em;
    margin-bottom: 0.75em;
  }
  .level-3 .flames {
    height: 2em;
    margin-bottom: 1.1em;
  }
  .flames svg {
    flex: 1;
    min-width: 0;
    height: calc(var(--tall) * 78%);
    margin: 0 -3.5%;
    overflow: visible;
    transform-origin: 50% 100%;
    animation:
      rise 0.4s ease-out calc(var(--i) * 35ms) both,
      flicker 0.34s ease-in-out calc(var(--i) * -90ms) infinite alternate;
  }
  .outer {
    fill: var(--flame);
  }
  .inner {
    fill: var(--core);
  }

  .fly {
    width: calc(var(--size) * 0.5em);
    height: calc(var(--size) * 0.5em);
    display: grid;
    place-items: center;
    animation: fly 1.1s cubic-bezier(0.15, 0.7, 0.4, 1) var(--wait) both;
  }
  .fly svg {
    width: 0.24em;
    height: 0.82em;
    scale: var(--size);
  }
  i {
    width: 34%;
    height: 34%;
    border-radius: 50%;
    background: var(--core);
    box-shadow: 0 0 0.12em 0.05em var(--flame);
  }

  .ball {
    width: 2.4em;
    height: 2.4em;
    border-radius: 50%;
    background: radial-gradient(
      circle at 55% 50%,
      #fffbe0 12%,
      #ffd23a 32%,
      #ff6a12 58%,
      #ff3a0a00 72%
    );
    animation: hit 0.7s ease-in both;
  }
  .jet {
    width: calc(var(--letters) * 0.5em + 4em);
    height: 1.1em;
    border-radius: 50%;
    background: radial-gradient(closest-side, #eafcff 30%, #35b6ff 55%, #1c3fd6 78%, transparent);
    filter: blur(0.06em);
    opacity: 0.85;
    animation: jet 0.5s ease-out both;
  }
  .smoke {
    width: 1.3em;
    height: 1.3em;
    border-radius: 50%;
    background: radial-gradient(closest-side, rgb(60 66 84 / 0.75), rgb(60 66 84 / 0));
    animation: smoke 1.6s ease-out calc(var(--i) * 110ms) both;
  }

  @keyframes pop {
    from {
      transform: scale(0) rotate(-14deg);
    }
    55% {
      transform: scale(1.22, 1.3);
    }
    78% {
      transform: scale(1.05, 0.9);
    }
  }
  @keyframes leave {
    82% {
      transform: none;
      opacity: 1;
    }
    100% {
      transform: scale(1.25);
      opacity: 0;
    }
  }
  @keyframes grow {
    from {
      scale: 0;
      opacity: 0;
    }
  }
  @keyframes spin {
    to {
      rotate: 1turn;
    }
  }
  @keyframes rise {
    from {
      scale: 0.6 0;
    }
  }
  @keyframes flicker {
    from {
      transform: scaleY(0.9) skewX(-4deg);
    }
    to {
      transform: scaleY(1.1) skewX(5deg);
    }
  }
  @keyframes fly {
    from {
      transform: translate(0, 0) scale(0.2);
      opacity: 0;
    }
    15% {
      opacity: 1;
    }
    70% {
      opacity: 1;
    }
    to {
      transform: translate(calc(var(--x) * 1em), calc(var(--y) * 1em + 0.6em)) rotate(var(--turn));
      opacity: 0;
    }
  }
  @keyframes hit {
    from {
      transform: translate(-70vw, -45vh) scale(0.35);
      opacity: 1;
    }
    55% {
      transform: none;
      opacity: 1;
    }
    to {
      transform: scale(2.4);
      opacity: 0;
    }
  }
  @keyframes jet {
    from {
      transform: translateX(-90vw);
    }
  }
  @keyframes smoke {
    from {
      transform: translate(calc((var(--i) - 2) * 0.9em), 0.4em) scale(0.3);
      opacity: 0;
    }
    30% {
      opacity: 1;
    }
    to {
      transform: translate(calc((var(--i) - 2) * 1.5em), -1.9em) scale(1.9);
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
    .stage :global(*),
    .stage * {
      animation: none;
    }
    .fly,
    .ball,
    .jet,
    .smoke {
      display: none;
    }
  }
</style>
