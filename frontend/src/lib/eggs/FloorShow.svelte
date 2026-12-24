<script lang="ts">
  import { onDestroy, untrack } from "svelte";
  import { MediaQuery } from "svelte/reactivity";
  import Critter from "./Critter.svelte";
  import { eggBetween, eggMarks, GAITS, walkAcross, WALKERS, type Egg, type Walker } from "./eggs";
  import FallingCards from "./FallingCards.svelte";
  import Fosforos from "./Fosforos.svelte";
  import Ignitro, { IGNITRO_MS } from "./Ignitro.svelte";
  import Mate from "./Mate.svelte";

  /**
   * The floor's surprises (./eggs): one comes out when a mano ends with enough points since the
   * last. It lies between the floor and the felt, so whoever crosses goes under the table, and
   * never catches the pointer. Only on a big screen, where the floor has room, and never with
   * reduced motion. Its place comes from the scene's variables (GameTable).
   */
  interface Props {
    gameId: string;
    target: number;
    /** Both sides' points together. */
    points: number;
    /** Manos over, once the table has caught up: when to look at the points. */
    manos: number;
    /** The partido is over: its summary takes the table. */
    over?: boolean;
    /** The factor on every animation's time (the profile's). */
    pace: number;
    /** One against one: the floor at the right has room for the name in two lines. */
    stacked?: boolean;
  }
  let { gameId, target, points, manos, over = false, pace, stacked = false }: Props = $props();

  const roomy = new MediaQuery("(min-width: 1200px) and (min-height: 600px)", false);
  const calm = new MediaQuery("(prefers-reduced-motion: reduce)", false);

  /** What isn't a walk lasts this long at the normal pace. */
  const SHOW_MS = { mate: 14_000, fosforos: 9_500, cartas: 12_000, ignitro: IGNITRO_MS };

  let layer = $state<HTMLElement>();
  let shown = $state<{ egg: Egg; key: number } | null>(null);
  let still = $state(false);
  let timers: ReturnType<typeof setTimeout>[] = [];
  const isWalker = (egg: Egg): egg is Walker => (WALKERS as readonly Egg[]).includes(egg);

  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
    still = false;
  }
  const later = (ms: number, run: () => void) => timers.push(setTimeout(run, ms));
  onDestroy(clear);

  // Points seen at the end of a mano. The first are the ones the table opened with: a reload
  // doesn't bring back an old one. Fewer is another partido at the same table.
  let seen: number | null = null;
  // Derived: only another mano over counts, not every view of the same one.
  const played = $derived(manos);
  $effect(() => {
    void played;
    const [now, before] = untrack(() => [points, seen]);
    seen = now;
    if (before === null || now <= before || untrack(() => over)) return;
    const egg = eggBetween(
      untrack(() => eggMarks(gameId, target)),
      before,
      now,
    );
    if (!egg || !roomy.current || calm.current) return;
    untrack(clear);
    shown = { egg, key: (untrack(() => shown?.key) ?? 0) + 1 };
    if (!isWalker(egg)) later(SHOW_MS[egg] * untrack(() => pace), () => (shown = null));
  });
  $effect(() => {
    if (over) {
      clear();
      shown = null;
    }
  });

  /** Sends a walker across, measured on the table as it is now. */
  function walk(kind: Walker) {
    return (el: HTMLElement) => {
      const floor = layer?.getBoundingClientRect();
      const felt = layer?.parentElement?.querySelector(".felt")?.getBoundingClientRect();
      if (!floor || !felt || !el.animate) return;
      const path = walkAcross(
        { width: floor.width, left: felt.left - floor.left, right: felt.right - floor.left },
        el.offsetWidth,
        GAITS[kind],
        untrack(() => pace),
      );
      const run = el.animate(
        path.points.map((p) => ({
          offset: p.at / path.ms,
          transform: `translateX(${p.x}px) scaleX(${p.back ? -1 : 1})`,
        })),
        { duration: path.ms, fill: "both" },
      );
      if (path.stop) {
        later(path.stop.from, () => (still = true));
        later(path.stop.to, () => (still = false));
      }
      later(path.ms, () => (shown = null));
      return () => run.cancel();
    };
  }
</script>

<div bind:this={layer} class="floor-show" aria-hidden="true" data-testid="floor-show">
  {#if shown}
    {#key shown.key}
      {@const egg = shown.egg}
      {#if isWalker(egg)}
        <div class="walker" data-egg={egg} {@attach walk(egg)}>
          <Critter kind={egg} {still} />
        </div>
      {:else if egg === "cartas"}
        <div data-egg={egg} style="--show: {SHOW_MS[egg] * pace}ms"><FallingCards /></div>
      {:else}
        <div class="spot" data-egg={egg} style="--show: {SHOW_MS[egg] * pace}ms">
          <div class="visit">
            {#if egg === "mate"}<Mate />{:else if egg === "ignitro"}<Ignitro
                {stacked}
              />{:else}<Fosforos />{/if}
          </div>
        </div>
      {/if}
    {/key}
  {/if}
</div>

<style>
  .floor-show {
    position: absolute;
    inset: 0;
    overflow: clip;
    pointer-events: none;
    /* How wide a visitor is: from the window's height, within the floor there is. */
    --egg: min(22dvh, var(--floor-left) * 0.7);
  }
  /* The lane they cross by: the floor just over the dock, under the scoreboard. */
  .walker {
    position: absolute;
    left: 0;
    bottom: calc(var(--hud-bottom, 0px) + 1.25rem);
    width: var(--egg);
    transform: translateX(-200%);
    will-change: transform;
  }
  /* What stays in one place goes on the free floor at the right. */
  .spot {
    --from: 130%;
    position: absolute;
    top: 0;
    right: 0;
    bottom: var(--hud-bottom, 0px);
    width: var(--floor-right);
    display: grid;
    place-items: center;
  }
  .spot > .visit {
    width: min(24dvh, var(--floor-right) * 0.74);
    animation: visit var(--show) ease-in-out both;
  }
  /* The name has the most in it to see. */
  .spot[data-egg="ignitro"] > .visit {
    width: min(32dvh, var(--floor-right) * 0.8);
  }
  /* A full table leaves none there: the lane at the left. */
  :global(.scene[data-cols="3"]) .spot {
    --from: -130%;
    right: auto;
    left: 0;
    bottom: calc(var(--hud-bottom, 0px) + 1.25rem);
    width: var(--floor-left);
    align-items: end;
  }
  :global(.scene[data-cols="3"]) .spot > .visit {
    width: min(17dvh, var(--egg));
  }
  /* Two against two leave only a strip there. With teams the name goes in one line over the
     scoreboard, beside the menu's button: behind the scoreboard it couldn't be read. */
  :global(.scene:not([data-cols="1"])) .spot[data-egg="ignitro"] {
    top: calc((100% - var(--hud-bottom, 0px)) * 0.05);
    right: auto;
    bottom: auto;
    left: 4rem;
    width: calc(var(--floor-left) - 5.25rem);
  }
  :global(.scene:not([data-cols="1"])) .spot[data-egg="ignitro"] > .visit {
    width: 100%;
  }
  @keyframes visit {
    0% {
      transform: translateX(var(--from));
    }
    8%,
    92% {
      transform: none;
      opacity: 1;
    }
    100% {
      transform: translateX(var(--from));
      opacity: 0;
    }
  }
  /* The fósforos fall where they are: only the end carries them off. */
  .spot:is([data-egg="fosforos"], [data-egg="ignitro"]) > .visit {
    animation-name: burnt-out;
  }
  @keyframes burnt-out {
    0%,
    90% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }
</style>
