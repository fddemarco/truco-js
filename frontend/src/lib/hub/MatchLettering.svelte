<script lang="ts">
  import { spell } from "./matches";

  // Words laid out with matches on the table: the app's name, the hub's title. By night they are lit: striking the
  // light (the night toggle) runs a flame from the first match to the last, and putting it out
  // is quick. Only the drawing: the heading's words are in the page (GamesHub).
  // Over something dark whatever the light, whoever shows it says with `lit` whether it burns (the story's curtain).
  let { text, lit }: { text: string; lit?: boolean } = $props();

  const word = $derived(spell(text));
  const heads = $derived([...word.matches.map((m) => ({ x: m.x2, y: m.y2 })), ...word.dots]);
  /** The flame's way across the title: left to right, the lower line a little behind. */
  const delay = (h: { x: number; y: number }) => Math.round((h.x / word.width) * 700 + h.y * 60);
  const turn = (m: (typeof word.matches)[number]) =>
    (Math.atan2(m.y2 - m.y1, m.x2 - m.x1) * 180) / Math.PI;
</script>

<svg
  viewBox="0 0 {word.width} {word.height}"
  aria-hidden="true"
  class:themed={lit === undefined}
  class:pale={lit !== undefined}
  class:lit
>
  <defs>
    <radialGradient id="hub-glow">
      <stop offset="0" stop-color="#ffd27a" stop-opacity="0.6" />
      <stop offset="0.35" stop-color="#ff9a2e" stop-opacity="0.22" />
      <stop offset="1" stop-color="#ff7a10" stop-opacity="0" />
    </radialGradient>
  </defs>
  <path
    class="shadow"
    d={word.matches
      .map((m) => `M${m.x1 + 0.05} ${m.y1 + 0.08}L${m.x2 + 0.05} ${m.y2 + 0.08}`)
      .join("")}
  />
  {#each word.matches as m, i (i)}
    <line class="stick" x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} />
    <line class="grain" x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} />
    <ellipse
      class="head"
      rx="0.155"
      ry="0.105"
      transform="translate({m.x2} {m.y2}) rotate({turn(m)})"
    />
  {/each}
  {#each word.dots as d, i (i)}
    <circle class="head" cx={d.x} cy={d.y} r="0.13" />
  {/each}
  {#each heads as h, i (i)}
    <g transform="translate({h.x} {h.y})">
      <g class="fire" style="--wait: {delay(h)}ms">
        <circle r="0.7" fill="url(#hub-glow)" />
        <g transform="scale(0.74)"
          ><g class="flame f{i % 3}">
            <path
              class="outer"
              d="M0 .13C-.2 .1-.2-.12-.09-.26C-.05-.36 0-.42 .01-.56C.12-.42 .22-.2 .17-.02C.14 .09 .08 .13 0 .13Z"
            />
            <path
              class="inner"
              d="M0 .1C-.1 .08-.1-.05-.03-.14C0-.2 .02-.24 .03-.3C.1-.2 .13-.07 .09 .02C.07 .08 .04 .1 0 .1Z"
            />
          </g></g
        >
      </g>
    </g>
  {/each}
</svg>

<style>
  /* By day the matches are dark, to stand out from the pale wood; by night they are pale
     against the dark, with the fire on them. */
  svg {
    --stick: #4a200c;
    --grain: #8a4a20;
    --head: #c01f10;
    --rim: #4a0d06;
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }
  .pale,
  :global(:root[data-theme="night"]) .themed {
    --stick: #ffe9b8;
    --grain: #c99a55;
    --head: #e8402a;
    --rim: #7c170c;
  }
  .shadow {
    stroke: rgb(40 18 4 / 0.38);
    stroke-width: 0.15;
    stroke-linecap: round;
  }
  .stick {
    stroke: var(--stick);
    stroke-width: 0.17;
  }
  .grain {
    stroke: var(--grain);
    stroke-width: 0.035;
    transform: translate(0.03px, 0.03px);
  }
  .head {
    fill: var(--head);
    stroke: var(--rim);
    stroke-width: 0.025;
  }
  .fire {
    opacity: 0;
    transform: scale(0.1);
    transition:
      opacity 90ms linear,
      transform 120ms ease-in;
  }
  .outer {
    fill: #ff9a1f;
  }
  .inner {
    fill: #fff0b0;
  }
  .lit .fire,
  :global(:root[data-theme="night"]) .themed .fire {
    opacity: 1;
    transform: none;
    transition:
      opacity 120ms linear var(--wait),
      transform 420ms cubic-bezier(0.2, 2.4, 0.5, 1) var(--wait);
  }
  /* A few drawings a second, not a smooth loop: a flame jumps, and it costs next to nothing. */
  @media (prefers-reduced-motion: no-preference) {
    .lit .flame,
    :global(:root[data-theme="night"]) .themed .flame {
      animation: flicker 1.1s step-end infinite;
    }
    .lit .f1,
    :global(:root[data-theme="night"]) .themed .f1 {
      animation-duration: 1.4s;
    }
    .lit .f2,
    :global(:root[data-theme="night"]) .themed .f2 {
      animation-duration: 0.9s;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fire,
    .lit .fire,
    :global(:root[data-theme="night"]) .themed .fire {
      transition: none;
    }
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
