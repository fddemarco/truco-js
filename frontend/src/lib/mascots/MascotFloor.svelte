<script lang="ts">
  import { untrack } from "svelte";
  import { MediaQuery, SvelteSet } from "svelte/reactivity";
  import { BIG_SCREEN } from "$lib/eggs/eggs";
  import { theme } from "$lib/theme.svelte";
  import { left } from "./drawing";
  import Mascot from "./Mascot.svelte";
  import { Visit } from "./visit.svelte";
  import {
    AGAIN_MS,
    between,
    catVisit,
    dogVisit,
    FIRST_MS,
    HELD,
    laneOf,
    mascotOf,
    OUT,
    PLACES,
    walks,
    type Lane,
    type Mascot as Who,
    type Step,
    type Thing,
  } from "./visits";

  /**
   * The mascots on the floor beside a table, on a computer: Nocturna by night and Pochoclo by day
   * (./visits). One comes soon after the table opens, so every game has one, and again every few
   * minutes. Never both: when the time of day changes, one leaves and then the other comes. What
   * they bring stays on the floor until the game ends. It is this screen's own show: when and who
   * says nothing about the game, and the others at the table see theirs.
   */
  interface Props {
    gameId: string;
    /** The picture of the game's matchbox, cut out. */
    box: string;
    /** The partido is over: its summary takes the table. */
    over?: boolean;
    /** The factor on every animation's time (the profile's). */
    pace: number;
    /** Somebody else has the floor (its surprises): nobody comes until it is free. */
    wait?: boolean;
    /** One of them is here. */
    here?: boolean;
    /** What the scoreboard's column holds, the felt, and what is under them on the left. */
    score: HTMLElement | undefined;
    felt: HTMLElement | undefined;
    under: HTMLElement | undefined;
  }
  let {
    gameId,
    box,
    over = false,
    pace,
    wait = false,
    here = $bindable(false),
    score,
    felt,
    under,
  }: Props = $props();

  const roomy = new MediaQuery(BIG_SCREEN, false);
  const calm = new MediaQuery("(prefers-reduced-motion: reduce)", false);
  /** Between the one who leaves and the one who comes, and when nobody had to leave. */
  const HANDOVER_MS = 600;
  const SOON_MS = 4000;
  /** How long until it looks again, when it can't come now. */
  const RETRY_MS = 3000;

  let layer = $state<HTMLElement>();
  let walker = $state<HTMLElement>();
  let lane = $state<Lane>({ width: 200, feet: 0 });
  let visit = $state.raw<Visit | null>(null);
  /** Where it is or is going (in its own widths), and how long it takes to get there. */
  let place = $state({ x: OUT, ms: 0, back: false });
  const floor = new SvelteSet<Thing>();
  const things = $derived([...floor].filter((t) => t !== (visit && HELD[visit.now.mood])));

  let last: Who | null = null;
  let toys = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function plan(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(come, ms);
  }

  function measure() {
    if (!layer || !score || !felt || !under) return;
    const from = layer.getBoundingClientRect();
    const board = (score.lastElementChild ?? score).getBoundingClientRect();
    lane = laneOf({
      right: board.right - from.left,
      top: Math.min(board.bottom, score.getBoundingClientRect().bottom) - from.top,
      bottom: under.getBoundingClientRect().top - from.top,
      felt: felt.getBoundingClientRect().left - from.left,
    });
  }

  function come() {
    if (wait || document.hidden) return plan(RETRY_MS);
    measure();
    last = who;
    place = { x: OUT, ms: 0, back: false };
    const steps = who === "cat" ? catVisit(floor.has("box")) : dogVisit(toy());
    visit = new Visit(who, steps[0], { begin, end });
    here = true;
    first = steps;
  }
  const toy = () => (toys++ % 2 ? "rope" : "play");

  // It walks from where it is drawn: the first step waits for it to be on the page.
  let first: Step[] | null = null;
  function arrive(el: HTMLElement) {
    walker = el;
    untrack(() => {
      if (first) visit?.play(first);
      first = null;
    });
  }

  function begin(step: Step): number {
    measure();
    const [at, from] = [walker, layer].map((el) => el?.getBoundingClientRect());
    const x = at && from && at.width ? (at.left - from.left) / at.width : place.x;
    if (step.leaves) floor.add(step.leaves);
    const held = HELD[step.mood];
    if (held) floor.add(held);
    if (!walks(step)) {
      place = { x: Math.max(0, x), ms: 0, back: false };
      return step.ms * pace;
    }
    const ms = calm.current ? 0 : (Math.abs(step.to - x) / step.speed) * 1000 * pace;
    place = { x: step.to, ms, back: step.to < x };
    return ms;
  }

  function end() {
    visit = null;
    here = false;
    plan(who === last ? between(AGAIN_MS) : HANDOVER_MS);
  }

  function leave() {
    clearTimeout(timer);
    visit?.stop();
    visit = null;
    here = false;
    last = null;
    floor.clear();
  }

  // A game at a time: another one at the same table starts with a clean floor. Derived: only that
  // counts, not every new view of the same game.
  const game = $derived(over || !roomy.current ? null : gameId);
  $effect(() => {
    if (game === null) return;
    untrack(() => plan(between(FIRST_MS)));
    return () => untrack(leave);
  });

  const who = $derived(mascotOf(theme.night));
  $effect(() => {
    void who;
    untrack(() => {
      if (visit) {
        if (visit.who !== who) visit.hurry();
      } else if (last && last !== who) plan(SOON_MS);
    });
  });
</script>

<svelte:window onresize={measure} />

<div
  bind:this={layer}
  class="mascots"
  aria-hidden="true"
  data-testid="mascots"
  style="--w: {lane.width}px; --feet: {lane.feet}px; --pace: {pace}"
>
  {#each things as what (what)}
    <svg
      viewBox="0 0 300 1"
      class="mascot thing"
      data-left={what}
      style="--x: {PLACES[what].x}; --y: {PLACES[what].y}"
    >
      <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own drawing (drawing.ts) -->
      {@html left(what, box)}
    </svg>
  {/each}
  {#if visit}
    <div
      {@attach arrive}
      class="walker"
      style="transform: translateX({place.x * 100}%); transition-duration: {place.ms}ms"
    >
      <div class:back={place.back}>
        <Mascot who={visit.who} step={visit.now} {box} onTap={() => visit?.tap()} />
      </div>
    </div>
  {/if}
</div>

<style>
  .mascots {
    position: absolute;
    inset: 0;
    overflow: clip;
    pointer-events: none;
  }
  /* Their feet are at 180 of the drawing's 200, which is two thirds as tall as it is wide. */
  .walker {
    position: absolute;
    left: 0;
    top: calc(var(--feet) - var(--w) * 0.6);
    width: var(--w);
    transition: transform 0s linear;
  }
  .back {
    transform: scaleX(-1);
  }
  .thing {
    position: absolute;
    left: calc(var(--w) * var(--x));
    top: calc(var(--feet) + var(--w) * var(--y));
    width: var(--w);
  }
</style>
