<script lang="ts">
  import type { Game } from "$lib/games";
  import { LABELS } from "./labels";
  import { PAINTED } from "./painted";

  // A game as a matchbox seen from above: its printed label on the sleeve, the striker along the
  // side, and the tray a little open with as many matches as people can play. It doesn't move: no
  // game's box does. The link around it, with the game's name, is the hub's.
  let { game }: { game: Game } = $props();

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
      </g>
    {/each}
  </svg>
  <div class="sleeve" data-box={game.id}>
    {#if painted}
      <img
        class="label"
        src="/hub/{game.id}.webp"
        srcset="/hub/{game.id}-tiny.webp 320w, /hub/{game.id}-small.webp 480w, /hub/{game.id}.webp {painted.width}w"
        sizes="(min-width: 640px) 17rem, 42vw"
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
    filter: drop-shadow(0 0.8cqw 0.8cqw rgb(30 12 2 / 0.4));
  }
  .head {
    fill: #c4301c;
    stroke: #7c170c;
    stroke-width: 1;
  }
  .closed {
    filter: saturate(0.4) brightness(0.85);
  }
  .closed .tray {
    display: none;
  }
</style>
