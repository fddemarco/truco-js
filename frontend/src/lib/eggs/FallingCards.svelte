<script lang="ts">
  import type { Suit } from "$lib/cards";
  import PlayingCard from "$lib/components/PlayingCard.svelte";

  // Somebody threw the deck up: the good cards come down, turning, on both sides of the table.
  const GOOD: [number, Suit][] = [
    [1, "espada"],
    [1, "basto"],
    [7, "espada"],
    [7, "oro"],
    [3, "copa"],
  ];
  // Spread evenly with a stride, so no two come down together: no randomness to seed.
  const CARDS = Array.from({ length: 18 }, (_, i) => ({
    face: i % 3 === 2 ? null : GOOD[(i * 2) % GOOD.length],
    left: i % 2 === 0,
    x: ((i * 37) % 100) / 100,
    wait: ((i * 7) % 18) / 18,
    turn: i % 4 < 2 ? 1 : -1,
  }));
</script>

{#each CARDS as c, i (i)}
  <div
    class="lane {c.left ? 'left' : 'right'}"
    style="--x: {c.x}; --wait: {c.wait}; --turn: {c.turn}"
  >
    <div class="fall">
      <div class="spin">
        {#if c.face}
          <PlayingCard number={c.face[0]} suit={c.face[1]} class="w-full shadow-md" />
        {:else}
          <PlayingCard faceDown class="w-full shadow-md" />
        {/if}
      </div>
    </div>
  </div>
{/each}

<style>
  .lane {
    --card-w: calc(var(--egg) * 0.34);
    position: absolute;
    top: 0;
    width: var(--card-w);
    /* They fade out over the dock: nothing bright goes by behind the moves. */
    height: calc(100% - var(--hud-bottom, 0px));
  }
  .lane.left {
    left: calc(var(--x) * (var(--floor-left) - var(--card-w)));
  }
  .lane.right {
    right: calc(var(--x) * (var(--floor-right) - var(--card-w)));
  }
  .fall {
    height: 100%;
    animation: fall calc(var(--show) * 0.55) linear calc(var(--show) * 0.45 * var(--wait)) both;
  }
  @keyframes fall {
    from {
      transform: translateY(calc(var(--card-w) * -2));
    }
    85% {
      opacity: 1;
    }
    to {
      opacity: 0;
      transform: translateY(100%);
    }
  }
  .spin {
    animation: spin calc(2.6s * var(--pace, 1)) ease-in-out infinite alternate;
  }
  @keyframes spin {
    from {
      transform: translateX(-35%) rotate(calc(var(--turn) * -35deg)) rotate3d(1, 0.4, 0, -50deg);
    }
    to {
      transform: translateX(35%) rotate(calc(var(--turn) * 40deg)) rotate3d(1, 0.4, 0, 50deg);
    }
  }
</style>
