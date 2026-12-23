<script lang="ts">
  import type { GameEntry } from "$lib/games";
  import { LABELS } from "./labels";
  import { PAINTED } from "./painted";

  // A game as a matchbox seen from above: its printed label on the sleeve, the striker along the
  // side, and the tray a little open with as many matches as people can play. Pointing at it (or
  // reaching it with the keyboard) opens the tray and moves one thing in the drawing. The link
  // around it, with the game's name, is the hub's.
  let { game }: { game: GameEntry } = $props();

  const painted = $derived(PAINTED[game.id]);
  const matches = $derived(Array.from({ length: game.players[1] }, (_, i) => i));
  const gap = $derived(Math.min(20, 104 / game.players[1]));
</script>

<div class="matchbox {game.id}" class:closed={!game.href} aria-hidden="true">
  <svg class="tray" viewBox="0 0 80 132" preserveAspectRatio="none">
    <rect
      x="1.5"
      y="1.5"
      width="77"
      height="129"
      rx="2"
      fill="#ead7ad"
      stroke="#1d1512"
      stroke-width="3"
    />
    <rect x="0" y="9" width="73" height="114" fill="#a88753" />
    {#each matches as i (i)}
      {@const y = 66 + (i - (matches.length - 1) / 2) * gap}
      <g transform="rotate({Math.sin(i * 7 + matches.length) * 2.5} 0 {y})">
        <rect
          x="0"
          y={y - 3}
          width="60"
          height="6"
          fill="#f6dfa8"
          stroke="#8a6432"
          stroke-width="1"
        />
        <ellipse class="head" cx="63" cy={y} rx="8" ry="5.5" />
        <path
          class="flame"
          d="M63 {y + 5}C53 {y + 3} 55 {y - 7} 60 {y - 12}C62 {y - 16} 63 {y - 19} 64 {y -
            24}C71 {y - 16} 75 {y - 7} 71 {y}C69 {y + 4} 67 {y + 5} 63 {y + 5}Z"
        />
      </g>
    {/each}
  </svg>
  <div class="sleeve">
    {#if painted}
      <img
        class="label"
        src="/hub/{game.id}.webp"
        srcset="/hub/{game.id}-small.webp 480w, /hub/{game.id}.webp {painted.width}w"
        sizes="(min-width: 640px) 17rem, 45vw"
        width={painted.width}
        height={painted.height}
        alt=""
      />
    {:else}
      <svg class="label" viewBox="0 0 300 200">{@html LABELS[game.id](game.name)}</svg>
    {/if}
    <div class="striker"></div>
  </div>
</div>

<style>
  .matchbox {
    position: relative;
    container-type: inline-size;
    padding-right: 8%;
  }
  .sleeve {
    position: relative;
    border-radius: 3px;
    box-shadow:
      0 0 0 1.5px #1d1512,
      0 1cqw 1.2cqw rgb(30 12 2 / 0.35),
      0 3.5cqw 5cqw rgb(30 12 2 / 0.35);
  }
  .label {
    display: block;
    width: 100%;
    height: auto;
    border-radius: 2px 2px 0 0;
    font-family: "Ranchers", "Arial Black", sans-serif;
    user-select: none;
  }
  /* The box's side, where a match is struck: brown phosphorus, dotted. */
  .striker {
    height: 5cqw;
    border-top: 1.5px solid #1d1512;
    border-radius: 0 0 2px 2px;
    background:
      radial-gradient(circle, #2c140c 32%, transparent 36%) 0 0 / 0.36rem 0.36rem,
      #7a3a26;
  }
  .tray {
    position: absolute;
    top: 2.5%;
    right: 0;
    width: 24%;
    height: 90%;
    transition: transform 260ms cubic-bezier(0.3, 1.4, 0.5, 1);
    filter: drop-shadow(0 0.8cqw 0.8cqw rgb(30 12 2 / 0.4));
  }
  .head {
    fill: #c4301c;
    stroke: #7c170c;
    stroke-width: 1;
  }
  .flame {
    fill: #ffb02e;
    stroke: #fff0b0;
    stroke-width: 1.5;
    opacity: 0;
  }
  .closed {
    filter: saturate(0.4) brightness(0.85);
  }
  .closed .tray {
    display: none;
  }

  /* What moves in each drawing. */
  .label :global(.gag) {
    transform-box: fill-box;
    transform-origin: 50% 50%;
    transition: transform 260ms cubic-bezier(0.3, 1.6, 0.5, 1);
  }
  :global(a:is(:hover, :focus-visible)) .tray {
    transform: translateX(32%);
  }
  :global(:root[data-theme="night"] a:is(:hover, :focus-visible)) .flame {
    opacity: 1;
  }
  /* The eyebrows go up: the seña of the ancho de espadas. */
  :global(a:is(:hover, :focus-visible)) .truco :global(.gag) {
    transform: translateY(-9px);
  }
  :global(a:is(:hover, :focus-visible)) .escoba :global(.gag) {
    transform: translateX(-10px) rotate(9deg);
  }
  :global(a:is(:hover, :focus-visible)) .chinchon :global(.blade-a) {
    transform: rotate(-9deg);
  }
  :global(a:is(:hover, :focus-visible)) .chinchon :global(.blade-b) {
    transform: rotate(9deg);
  }
  :global(a:is(:hover, :focus-visible)) .conga :global(.drum-a) {
    transform: translateY(-9px) rotate(5deg);
  }
  :global(a:is(:hover, :focus-visible)) .conga :global(.drum-b) {
    transform: rotate(-4deg);
  }
  :global(a:is(:hover, :focus-visible)) .chancho :global(.gag) {
    transform: translateY(5px) scale(1.05, 0.86);
  }
  :global(a:is(:hover, :focus-visible)) .casita :global(.gag) {
    transform: translate(9px, -7px) rotate(5deg);
  }
  .canasta :global(.gag) {
    transform-origin: 50% 100%;
  }
  :global(a:is(:hover, :focus-visible)) .canasta :global(.gag) {
    transform: translateY(-9px);
  }
  /* The glasses slip and the face gives itself away. */
  :global(a:is(:hover, :focus-visible)) .poker :global(.gag) {
    transform: translateY(17px) rotate(-5deg);
  }
  .domino :global(.gag) {
    transform-box: view-box;
    transform-origin: 0 0;
  }
  :global(a:is(:hover, :focus-visible)) .domino :global(.gag) {
    transform: rotate(9deg);
  }
  .palabras :global(.gag) {
    transform-origin: 50% 10%;
  }
  :global(a:is(:hover, :focus-visible)) .palabras :global(.gag) {
    transform: rotate(22deg);
  }
  :global(a:is(:hover, :focus-visible)) .generala :global(.gag) {
    transform: translateY(-14px) rotate(-8deg);
  }
  :global(a:is(:hover, :focus-visible)) .naval :global(.gag) {
    transform: translate(-6px, 4px) rotate(-4deg);
  }
  :global(a:is(:hover, :focus-visible)) .solitario :global(.gag) {
    transform: translate(-14px, -8px);
  }
  :global(a:is(:hover, :focus-visible)) .mahjong :global(.gag) {
    transform: translateX(9px);
  }
  :global(a:is(:hover, :focus-visible)) .bolita :global(.gag) {
    transform: translateY(-15px) rotate(8deg);
  }
  @media (prefers-reduced-motion: reduce) {
    .tray,
    .label :global(.gag) {
      transition: none;
    }
  }
</style>
