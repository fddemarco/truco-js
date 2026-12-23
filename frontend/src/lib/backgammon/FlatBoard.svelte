<script lang="ts">
  import { onMount } from "svelte";
  import { calm } from "$lib/stage/ease";
  import { knock } from "$lib/stage/knock";
  import DieFace from "$lib/stage/dice/DieFace.svelte";
  import { tossLeft } from "$lib/stage/dice/toss";
  import Board from "./Board.svelte";
  import type { BoardAsks, BoardDie, BoardShow, BoardTable, Throw } from "./show";

  // The table where there is no WebGL: the same promises as the 3D one (`show.ts`), drawn flat.
  // The faces that flicker while the dice roll mean nothing: the server's come last.
  let {
    onready,
    asks,
    pace,
  }: { onready: (show: BoardShow) => void; asks: BoardAsks; pace: () => number } = $props();

  let table = $state.raw<BoardTable | null>(null);
  let dice = $state.raw<readonly BoardDie[]>([]);
  let rolling = $state(false);
  let tall = $state(false);
  let started: number | null = null;
  let flicker: ReturnType<typeof setInterval> | undefined;
  let landing: ReturnType<typeof setTimeout> | undefined;
  let land = () => {};

  function stop() {
    clearInterval(flicker);
    clearTimeout(landing);
    [rolling, started, landing] = [false, null, undefined];
    land();
    land = () => {};
  }
  function shake() {
    stop();
    started = performance.now();
    rolling = true;
    if (calm()) return;
    const any = () => ({ n: 1 + Math.floor(Math.random() * 6), spent: false });
    flicker = setInterval(() => {
      dice = [any(), any()];
      knock({ pitch: 1300, volume: 0.15 });
    }, 90);
  }

  const show: BoardShow = {
    set(next) {
      table = next;
      if (landing !== undefined) return;
      if (rolling) stop();
      // Between turns the last roll stays, as played.
      dice = next.dice.length ? next.dice : dice.map(({ n }) => ({ n, spent: true }));
    },
    shake,
    roll(thrown: Throw) {
      if (started === null || landing !== undefined) shake();
      const since = (performance.now() - started!) / 1000 / pace();
      return new Promise<void>((done) => {
        land = done;
        const finish = () => {
          dice = thrown.dice.map((n) => ({ n, spent: false }));
          stop();
        };
        if (calm()) finish();
        else landing = setTimeout(finish, 1000 * pace() * tossLeft(since) - 60);
      });
    },
    dispose: stop,
  };

  let box: HTMLElement;
  onMount(() => {
    onready(show);
    const sized = new ResizeObserver(() => (tall = box.clientWidth < box.clientHeight));
    sized.observe(box);
    return () => {
      sized.disconnect();
      stop();
    };
  });
</script>

<div class="flat" class:tall bind:this={box} data-testid="flat-board">
  <button
    type="button"
    class="dice"
    class:rolling
    tabindex="-1"
    aria-hidden="true"
    onclick={() => asks.throwIt()}
  >
    {#each dice as { n, spent }, i (i)}
      <span class:spent data-testid="die"><DieFace {n} class="w-10" /></span>
    {/each}
  </button>
  <div class="board">
    {#if table}
      <Board {table} {tall} onpoint={(point) => asks.tap(point)} class="h-full w-full" />
    {/if}
  </div>
</div>

<style>
  .flat {
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    justify-content: center;
    gap: 0.75rem;
    width: 100%;
    height: 100%;
    min-height: 0;
  }
  .flat.tall {
    flex-direction: column;
  }
  .board {
    min-width: 0;
    min-height: 0;
    flex: 1;
    height: 100%;
    width: 100%;
  }
  .dice {
    display: flex;
    min-width: 2.75rem;
    min-height: 2.75rem;
    flex: none;
    flex-direction: column;
    gap: 0.5rem;
  }
  .tall .dice {
    flex-direction: row;
  }
  .dice span {
    display: block;
    filter: drop-shadow(0 3px 4px rgb(0 0 0 / 0.5));
    transition: opacity 0.2s;
  }
  .dice .spent {
    opacity: 0.35;
  }
  @media (prefers-reduced-motion: no-preference) {
    .dice.rolling span {
      animation: roll 0.35s linear infinite;
    }
  }
  @keyframes roll {
    50% {
      transform: translateY(-18%) rotate(180deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
</style>
