<script lang="ts">
  import type { GameEntry } from "$lib/games";
  import { PAINTED } from "./painted";

  // A game as a painted matchbook (static/hub/, lib/hub/painted.ts), with as many matches as
  // people can play standing behind the cover. Pointing at it (or reaching it with the keyboard)
  // pulls them out. A game not painted yet has the drawn box instead (Matchbox). The link around
  // it, with the game's name, is the hub's.
  let { game, big = false }: { game: GameEntry; big?: boolean } = $props();

  const size = $derived(PAINTED[game.id]!);
  const matches = $derived(Array.from({ length: game.players[1] }, (_, i) => i));
  const STEP = 13;
  const src = $derived(`/hub/${game.id}`);
</script>

<div class="matchbox book {game.id}" class:closed={!game.href} aria-hidden="true">
  <svg viewBox="0 0 100 34">
    {#each matches as i (i)}
      {@const x = 50 + (i - (matches.length - 1) / 2) * STEP}
      {@const y = 15 + Math.sin(i * 5 + matches.length) * 1.4}
      <rect class="stick" x={x - 2.6} y={y - 2} width="5.2" height="36" />
      <rect class="head" x={x - 3.4} y={y - 5} width="6.8" height="8.5" rx="3" />
      <path
        class="flame"
        d="M{x} {y - 1}C{x - 5} {y - 2} {x - 4} {y - 8} {x - 1} {y - 11}C{x} {y - 13} {x} {y -
          14} {x + 0.5} {y - 15}C{x + 4} {y - 11} {x + 5} {y - 6} {x + 3.5} {y - 3}C{x + 2.5} {y -
          1.5} {x + 1.5} {y - 1} {x} {y - 1}Z"
      />
    {/each}
  </svg>
  <img
    src="{src}.webp"
    srcset="{src}-small.webp 480w, {src}.webp {size.width}w"
    sizes={big ? "(min-width: 640px) 22rem, 20rem" : "(min-width: 640px) 17rem, 45vw"}
    width={size.width}
    height={size.height}
    alt=""
  />
</div>

<style>
  .book {
    position: relative;
    container-type: inline-size;
    padding-top: 13%;
  }
  img {
    position: relative;
    display: block;
    width: 100%;
    height: auto;
    user-select: none;
    filter: drop-shadow(0 3cqw 3cqw rgb(30 12 2 / 0.45));
  }
  svg {
    position: absolute;
    top: 0;
    left: 6%;
    width: 86%;
    overflow: visible;
    transition: transform 260ms cubic-bezier(0.3, 1.4, 0.5, 1);
  }
  .stick {
    fill: #efdcae;
    stroke: #3a1a0a;
    stroke-width: 0.8;
  }
  .head {
    fill: #c4301c;
    stroke: #4a0d06;
    stroke-width: 0.8;
  }
  .flame {
    fill: #ffb02e;
    stroke: #fff0b0;
    stroke-width: 0.8;
    opacity: 0;
  }
  .closed {
    filter: saturate(0.4) brightness(0.85);
  }
  .closed svg {
    display: none;
  }
  :global(a:is(:hover, :focus-visible)) svg {
    transform: translateY(-4cqw);
  }
  :global(:root[data-theme="night"] a:is(:hover, :focus-visible)) .flame {
    opacity: 1;
  }
  @media (prefers-reduced-motion: reduce) {
    svg {
      transition: none;
    }
  }
</style>
