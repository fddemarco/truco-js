<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "$lib/i18n.svelte";
  import { calm } from "$lib/stage/ease";
  import { knock } from "$lib/stage/knock";
  import DieFace from "$lib/stage/dice/DieFace.svelte";
  import { tossLeft } from "$lib/stage/dice/toss";
  import type { DiceShow, Throw } from "./show";
  import { DICE } from "./types";

  // The dice where there is no WebGL: the same promises as the 3D table (`show.ts`), drawn
  // flat. The faces that flicker while the dice roll mean nothing: the server's come last.
  let {
    onready,
    pick,
    pace,
  }: { onready: (show: DiceShow) => void; pick: (die: number) => void; pace: () => number } =
    $props();

  let dice = $state.raw<readonly number[]>([]);
  let kept = $state.raw<readonly number[]>([]);
  let rolling = $state.raw<readonly number[]>([]);
  let cheering = $state(false);
  let started: number | null = null;
  let flicker: ReturnType<typeof setInterval> | undefined;
  let landing: ReturnType<typeof setTimeout> | undefined;
  let land = () => {};

  function stop() {
    clearInterval(flicker);
    clearTimeout(landing);
    [rolling, started] = [[], null];
    land();
    land = () => {};
  }
  function shake(keep: readonly number[]) {
    stop();
    kept = keep;
    started = performance.now();
    rolling = DICE.filter((i) => !keep.includes(i));
    if (calm()) return;
    const before = dice;
    const any = () => 1 + Math.floor(Math.random() * 6);
    flicker = setInterval(() => {
      dice = DICE.map((i) => (keep.includes(i) ? before[i] : any()));
      knock({ pitch: 1300, volume: 0.15 });
    }, 90);
  }

  const show: DiceShow = {
    set(next, keep) {
      if (landing !== undefined && rolling.length) return;
      stop();
      if (next.length) [dice, kept] = [next, keep];
    },
    shake,
    roll(thrown: Throw) {
      if (started === null || landing !== undefined) shake(thrown.kept);
      const since = (performance.now() - started!) / 1000 / pace();
      return new Promise<void>((done) => {
        land = done;
        const finish = () => {
          dice = thrown.dice;
          landing = undefined;
          stop();
        };
        if (calm()) finish();
        else landing = setTimeout(finish, 1000 * pace() * tossLeft(since) - 60);
      });
    },
    cheer() {
      cheering = true;
      setTimeout(() => (cheering = false), 1200);
    },
    dispose: stop,
  };

  onMount(() => {
    onready(show);
    return stop;
  });
</script>

<div class="flat" class:cheering data-testid="flat-dice">
  {#each dice as n, i (i)}
    <button
      type="button"
      class="die"
      class:kept={kept.includes(i)}
      class:rolling={rolling.includes(i)}
      style="--turn: {[-7, 5, -3, 8, -5][i]}deg; --i: {i}"
      aria-label={t("generala.die", { i: i + 1, n })}
      aria-pressed={kept.includes(i)}
      onclick={() => pick(i)}><DieFace {n} class="w-full" /></button
    >
  {/each}
</div>

<style>
  .flat {
    display: flex;
    justify-content: center;
    gap: 4%;
    width: min(100%, 34rem);
    padding: 1rem;
  }
  .die {
    flex: 0 1 5rem;
    transform: rotate(var(--turn));
    transition: transform 0.2s;
    border-radius: 20%;
    filter: drop-shadow(0 4px 5px rgb(0 0 0 / 0.5));
  }
  .die.kept {
    transform: translateY(45%);
    box-shadow: 0 0 0 3px #fcd34d;
  }
  .die:focus-visible {
    outline: 3px solid #fde68a;
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: no-preference) {
    .die.rolling {
      animation: roll 0.35s linear infinite;
      animation-delay: calc(var(--i) * -0.07s);
    }
    .cheering .die {
      animation: hop 0.5s ease-out 2;
      animation-delay: calc(var(--i) * 0.08s);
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
  @keyframes hop {
    50% {
      transform: translateY(-35%);
    }
  }
</style>
