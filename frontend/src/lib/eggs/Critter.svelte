<script lang="ts">
  import type { Walker } from "./eggs";

  /**
   * Who crosses the floor beside the table, drawn in the page: seen from the side, walking to
   * the right, feet on y = 156. `still`: it stopped, and looks around (or, the tero, shouts).
   * Decoration only: the walk itself is FloorShow's.
   */
  let { kind, still = false }: { kind: Walker; still?: boolean } = $props();
</script>

<!-- A leg: swings from the hip (x, y), its foot on the floor. -->
{#snippet leg(x: number, y: number, w: number, colour: string, foot: string, beat: 0 | 1)}
  <g class="leg beat-{beat}" style="transform-origin: {x}px {y}px">
    <path d="M{x} {y}V150" class="line" stroke-width={w + 5} />
    <path d="M{x} 150h{w * 0.45}" class="line" stroke-width={w + 5} />
    <path d="M{x} {y}V150" stroke={colour} stroke-width={w} />
    <path d="M{x} 150h{w * 0.45}" stroke={foot} stroke-width={w} />
  </g>
{/snippet}

<svg viewBox="0 0 260 170" class="critter {kind}" class:still aria-hidden="true">
  <ellipse cx="128" cy="158" rx="88" ry="7" fill="rgb(0 0 0 / 0.35)" />
  <g class="body">
    {#if kind === "carpincho"}
      {@render leg(84, 116, 17, "#8a5a30", "#5a3820", 1)}
      {@render leg(158, 116, 17, "#8a5a30", "#5a3820", 0)}
      <path
        d="M48 96c0-36 28-50 66-50 30 0 48 6 62 18 12 12 12 36 2 50-10 13-34 18-66 18-42 0-64-8-64-36z"
        fill="#b67a43"
        class="edge"
      />
      <path d="M62 116c22 14 86 15 112 0-6 13-30 16-60 16-30 0-46-4-52-16z" fill="#936034" />
      <path
        d="M74 66l-7 9M94 58l-7 9M116 56l-7 9M84 84l-7 9M106 78l-7 9M130 74l-7 9M70 100l-6 8"
        stroke="#8a5a30"
        stroke-width="4"
      />
      {@render leg(72, 114, 18, "#b67a43", "#6b4426", 0)}
      {@render leg(172, 114, 18, "#b67a43", "#6b4426", 1)}
      <g class="head" style="transform-origin: 172px 84px">
        <path
          d="M160 40c10-10 28-12 42-8 14 3 32 6 38 12 7 8 7 32 2 41-5 8-20 9-38 9-26 0-44-8-49-24-3-12-2-23 5-30z"
          fill="#b67a43"
          class="edge"
        />
        <path
          d="M216 38c12 2 21 4 25 9 5 9 5 28 1 36-4 6-14 8-24 8-8-16-9-38-2-53z"
          fill="#7d5130"
        />
        <ellipse cx="166" cy="34" rx="9" ry="10" fill="#936034" class="edge" />
        <ellipse cx="184" cy="31" rx="8" ry="9" fill="#936034" class="edge" />
        <g class="eyes" style="transform-origin: 196px 52px">
          <ellipse cx="196" cy="52" rx="6.5" ry="6" fill="#1d120b" />
          <circle cx="198" cy="50" r="2" fill="#fff" />
        </g>
        <path d="M187 50c3-9 16-9 19 0z" fill="#936034" class="fine" />
        <path d="M236 52c3 2 4 5 3 8" class="line" stroke-width="5" />
        <path d="M240 74c-8 6-16 6-24 3" class="line" stroke-width="4" />
        <ellipse cx="203" cy="70" rx="8" ry="5" fill="#e08a6a" opacity="0.55" />
        <!-- an orange, kept in balance -->
        <g class="orange" style="transform-origin: 176px 26px">
          <circle cx="176" cy="8" r="17" fill="#f59322" class="edge" />
          <path d="M165 3c3-6 8-8 13-7" stroke="#ffd08a" stroke-width="4" />
          <path d="M177-9c4-8 13-9 18-5-4 7-12 9-18 5z" fill="#4e9a3a" class="fine" />
        </g>
      </g>
    {:else}
      {@render leg(118, 104, 4, "#c8443c", "#c8443c", 1)}
      <g class="head" style="transform-origin: 156px 62px">
        <path d="M142 72c0-28 4-42 14-50l24 8c-2 16-8 32-16 46z" fill="#8f8a83" class="edge" />
        <path d="M158 28C146 18 134 14 118 14c10 8 20 16 32 22z" fill="#23262e" class="edge" />
        <circle cx="168" cy="30" r="16" fill="#8f8a83" class="edge" />
        <path d="M172 16c8 2 12 8 12 14-2 10-8 14-14 15 5-9 6-19 2-29z" fill="#23262e" />
        <path
          class="beak-low edge"
          style="transform-origin: 182px 34px"
          d="M182 34l20 2-20 5z"
          fill="#c8443c"
        />
        <path d="M182 26l28 7-28 3z" fill="#e2574c" class="edge" />
        <path d="M200 30.5l10 2.5-10 1z" fill="#23262e" />
        <circle cx="172" cy="28" r="5.5" fill="#e2342c" class="fine" />
        <circle cx="173" cy="28" r="2.3" fill="#1d120b" />
      </g>
      <path d="M40 74l34 4-6 18-32-2z" fill="#f6f2ea" class="edge" />
      <path d="M38 73l18 3-4 19-17-2z" fill="#23262e" />
      <path
        d="M66 78c22-26 64-34 92-20 12 8 8 34-10 46-22 14-60 10-82-26z"
        fill="#fbf8f1"
        class="edge"
      />
      <path d="M140 52c16-2 26 8 22 24-3 14-14 22-24 22-12-10-10-34 2-46z" fill="#23262e" />
      <g class="wing" style="transform-origin: 138px 64px">
        <path
          d="M146 62c-26-14-66-6-92 18 24 14 66 18 86 4 8-6 10-14 6-22z"
          fill="#8f8a83"
          class="edge"
        />
        <path d="M54 80c20 11 50 15 70 10-16-10-44-16-70-10z" fill="#23262e" />
        <path d="M128 66c-12-6-28-5-40 1" stroke="#b9b3a8" stroke-width="5" />
      </g>
      {@render leg(104, 106, 4, "#e2574c", "#e2574c", 0)}
    {/if}
  </g>
  {#if kind === "tero"}
    <g class="call">
      <path
        d="M196-34h92a14 14 0 0 1 14 14v14a14 14 0 0 1-14 14h-74l-16 14 2-15a14 14 0 0 1-14-13v-14a14 14 0 0 1 14-14z"
        fill="#fff"
        class="edge"
      />
      <text x="242" y="-6">¡tero, tero!</text>
    </g>
  {/if}
</svg>

<style>
  .critter {
    display: block;
    width: 100%;
    overflow: visible;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    --step: 0.5s;
  }
  .carpincho {
    --step: 0.9s;
  }
  .tero {
    --step: 0.26s;
  }
  .line,
  .edge,
  .fine {
    stroke: #1d120b;
  }
  .edge {
    stroke-width: 4;
  }
  .fine {
    stroke-width: 2.5;
  }

  /* A step: the legs swing in two pairs, and the body rises twice as often. */
  .leg {
    animation: swing calc(var(--step) * var(--pace, 1)) ease-in-out infinite alternate;
  }
  .beat-1 {
    animation-direction: alternate-reverse;
  }
  @keyframes swing {
    from {
      transform: rotate(20deg);
    }
    to {
      transform: rotate(-20deg);
    }
  }
  .body {
    animation: bob calc(var(--step) * var(--pace, 1)) ease-in-out infinite;
  }
  @keyframes bob {
    50% {
      transform: translateY(-3px);
    }
  }
  .orange {
    animation: balance calc(1.1s * var(--pace, 1)) ease-in-out infinite alternate;
  }
  @keyframes balance {
    from {
      transform: rotate(-7deg);
    }
    to {
      transform: rotate(7deg);
    }
  }

  .call {
    opacity: 0;
    transform-origin: 200px 20px;
    transform: scale(0.5);
    transition:
      opacity 0.15s,
      transform 0.2s ease-out;
  }
  .still .call {
    opacity: 1;
    transform: none;
  }
  .call text {
    fill: #1d120b;
    font-size: 18px;
    font-weight: 800;
    text-anchor: middle;
  }

  /* Stopped: the legs come to rest, and the head has a look. */
  .leg,
  .head,
  .wing,
  .beak-low {
    transition: transform 0.15s ease-out;
  }
  .still .leg,
  .still .body {
    animation: none;
  }
  .still .eyes {
    animation: blink calc(1.6s * var(--pace, 1)) linear infinite;
  }
  @keyframes blink {
    0%,
    42%,
    58%,
    100% {
      transform: none;
    }
    50% {
      transform: scaleY(0.1);
    }
  }
  .tero.still .head {
    animation: shout calc(0.5s * var(--pace, 1)) ease-in-out infinite alternate;
  }
  .tero.still .beak-low {
    transform: rotate(20deg);
  }
  .tero.still .wing {
    animation: flutter calc(0.25s * var(--pace, 1)) ease-in-out infinite alternate;
  }
  @keyframes shout {
    to {
      transform: rotate(-14deg);
    }
  }
  @keyframes flutter {
    to {
      transform: rotate(14deg);
    }
  }
</style>
