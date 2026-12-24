<script lang="ts" module>
  /** How long it all takes at the normal pace, in ms: laid, lit, burnt and gone. */
  export const IGNITRO_MS = 12_500;
</script>

<script lang="ts">
  import { APP_NAME } from "$lib/app";
  import { FLAME, spell } from "$lib/hub/matches";

  // The app's name in matches, as on the hub's title: they fall into place letter by letter, a
  // flame runs through them, each burns from its head to its end, and the name is left in embers.
  // In two lines (ig-ni-tro) they are as big as a narrow floor allows.
  let { stacked = false }: { stacked?: boolean } = $props();

  const word = $derived(
    spell(stacked ? `${APP_NAME.slice(0, 4)}\n${APP_NAME.slice(4)}` : APP_NAME),
  );
  /** From the first match laid to the last, and the flame's way across the name, in s. */
  const LAID = 2.3;
  const RUN = 1.3;
  const matches = $derived(
    word.matches.map((m, i) => ({
      x: m.x2,
      y: m.y2,
      long: Math.hypot(m.x2 - m.x1, m.y2 - m.y1),
      turn: (Math.atan2(m.y2 - m.y1, m.x2 - m.x1) * 180) / Math.PI,
      laid: (i / word.matches.length) * LAID,
      lit: (m.x2 / word.width) * RUN + m.y2 * 0.08,
    })),
  );
</script>

<svg viewBox="0 0.3 {word.width} {word.height - 0.3}" aria-hidden="true">
  <defs>
    <radialGradient id="ignitro-glow">
      <stop offset="0" stop-color="#ffb84a" stop-opacity="0.42" />
      <stop offset="0.5" stop-color="#ff8a2a" stop-opacity="0.16" />
      <stop offset="1" stop-color="#ff7a10" stop-opacity="0" />
    </radialGradient>
  </defs>
  <ellipse
    class="glow"
    cx={word.width / 2}
    cy={word.height / 2 + 0.2}
    rx={word.width * 0.85}
    ry={word.height * 0.8}
    fill="url(#ignitro-glow)"
  />
  <!-- Each match lies along its own x axis, with its head at the origin. -->
  {#each matches as m, i (i)}
    <g
      transform="translate({m.x} {m.y}) rotate({m.turn})"
      style="--laid: {m.laid}s; --lit: {m.lit}s; --long: {-m.long}px"
    >
      <g class="match">
        <line class="edge" x2={-m.long} />
        <line class="stick" x2={-m.long} />
        <line class="burnt" x2={-m.long} pathLength="1" />
        <line class="ember" x2={-m.long} pathLength="1" />
        <ellipse class="head" rx="0.155" ry="0.115" />
        <ellipse class="head black" rx="0.155" ry="0.115" />
      </g>
    </g>
  {/each}
  <!-- Over every match, or the next letter's would cross them. -->
  {#each matches as m, i (i)}
    <g
      transform="translate({m.x} {m.y}) rotate({m.turn})"
      style="--lit: {m.lit}s; --long: {-m.long}px"
    >
      <g class="along">
        <g transform="rotate({-m.turn})">
          <g class="fire">
            <g class="flame f{i % 3}">
              <path fill="#ff9a1f" d={FLAME.outer} />
              <path fill="#fff0b0" d={FLAME.inner} />
            </g>
          </g>
        </g>
      </g>
    </g>
  {/each}
</svg>

<style>
  svg {
    --at: 3s; /* the first match catches */
    display: block;
    width: 100%;
    overflow: visible;
  }
  line {
    stroke-linecap: round;
  }
  .edge {
    stroke: #1d120b;
    stroke-width: 0.25;
  }
  .stick {
    stroke: #f0d49a;
    stroke-width: 0.16;
  }
  .head {
    fill: #d6402f;
    stroke: #1d120b;
    stroke-width: 0.04;
  }
  .match {
    animation: lay calc(0.55s * var(--pace, 1)) cubic-bezier(0.3, 0.8, 0.4, 1.15)
      calc(var(--laid) * var(--pace, 1)) both;
  }
  @keyframes lay {
    from {
      opacity: 0;
      transform: translate(0.5px, -1.6px) rotate(130deg) scale(1.5);
    }
    40% {
      opacity: 1;
    }
  }
  /* The flame stays on the head while the name lights up, then goes down the match, and what it
     leaves behind is black with an ember in it. */
  .along,
  .burnt,
  .ember {
    animation: calc(2.6s * var(--pace, 1)) ease-in-out
      calc((var(--at) + 2.2s + var(--lit) * 0.6) * var(--pace, 1)) both;
  }
  .along {
    animation-name: along;
  }
  @keyframes along {
    to {
      transform: translateX(var(--long));
    }
  }
  .burnt,
  .ember {
    stroke-dasharray: 1 2;
    animation-name: burn;
  }
  .burnt {
    stroke: #3a2f2a;
    stroke-width: 0.15;
  }
  .ember {
    stroke: #ff6a1c;
    stroke-width: 0.1;
    animation:
      burn calc(2.6s * var(--pace, 1)) ease-in-out
        calc((var(--at) + 2.2s + var(--lit) * 0.6) * var(--pace, 1)) both,
      cool calc(2.4s * var(--pace, 1)) ease-in
        calc((var(--at) + 5.4s + var(--lit) * 0.6) * var(--pace, 1)) both;
  }
  @keyframes burn {
    from {
      stroke-dashoffset: 1.2;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes cool {
    to {
      opacity: 0.12;
    }
  }
  .black {
    fill: #2b211c;
    animation: seen calc(1.2s * var(--pace, 1)) linear
      calc((var(--at) + 1.6s + var(--lit)) * var(--pace, 1)) both;
  }
  @keyframes seen {
    from {
      opacity: 0;
    }
  }
  .fire {
    animation: fire calc(4.6s * var(--pace, 1)) linear
      calc((var(--at) + var(--lit)) * var(--pace, 1)) both;
  }
  @keyframes fire {
    0% {
      opacity: 0;
      transform: scale(0.1);
    }
    4% {
      opacity: 1;
      transform: scale(1.5);
    }
    9%,
    84% {
      opacity: 1;
      transform: scale(0.9);
    }
    100% {
      opacity: 0;
      transform: scale(0.15);
    }
  }
  .glow {
    animation: glow calc(6.4s * var(--pace, 1)) ease-in-out calc(var(--at) * var(--pace, 1)) both;
  }
  @keyframes glow {
    0%,
    100% {
      opacity: 0;
    }
    25%,
    65% {
      opacity: 1;
    }
  }
  /* A few drawings a second, as on the hub: a flame jumps, and it costs next to nothing. */
  .flame {
    animation: flicker 0.9s step-end infinite;
  }
  .f1 {
    animation-duration: 1.1s;
  }
  .f2 {
    animation-duration: 0.7s;
  }
  @keyframes flicker {
    0% {
      transform: none;
    }
    25% {
      transform: scale(0.94, 1.1) skewX(-4deg);
    }
    50% {
      transform: scale(1.05, 0.92) skewX(3deg);
    }
    75% {
      transform: scale(0.97, 1.05) skewX(5deg);
    }
  }
</style>
