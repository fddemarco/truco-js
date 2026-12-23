<script lang="ts">
  import { onMount } from "svelte";
  import { calm, ease, mixed } from "$lib/stage/ease";
  import { animate } from "./frames";
  import type { Round, Step } from "./game";
  import { CUP_WIDTH, GAP, MAX_FRAME_S, placeX, stepSeconds, swapAt } from "./motion";
  import { EXTRA_BALLS, PALETTE, type Moment } from "./party";
  import type { CupShow } from "./show";

  /**
   * The cup game without 3D, for a browser that can't draw it: the same cups on the same paths,
   * seen from above at an angle. The ball is drawn inside its cup's own element, so here too it
   * only moves because the cup does (B1.2).
   */
  let { onready, onTap }: { onready: (show: CupShow) => void; onTap: (place: number) => void } =
    $props();

  interface Cup {
    id: number;
    x: number;
    z: number;
    up: number;
    /** Flown off the table, from 0 to 1: kicked, or from above. */
    off: number;
    kicked: boolean;
    /** Its colour in Modo Fiesta. */
    coat: string | null;
    marked: boolean;
  }
  /** A ball: in the cup `holder` or, while that is null, loose on the felt. */
  interface Ball {
    colour: string;
    holder: number | null;
    x: number;
    z: number;
  }
  const ORANGE = "#ff8a1f";
  let cups = $state<Cup[]>([]);
  /** The balls, the first one first. */
  let balls = $state<Ball[]>([]);
  let glass = $state(false);
  let beer = $state(false);
  let dark = $state(false);
  let room = $state(3);
  let ids = 0;
  let half = $derived(placeX(room - 1, room) + GAP / 2);
  let alive = true;

  const run = (seconds: number, step: (t: number) => void, maxDt?: number) =>
    animate(seconds, step, maxDt, () => alive);
  /** The cups by where they are now, left to right. */
  const placed = () => [...cups].sort((a, b) => a.x - b.x);

  async function lift(which: Cup[], up: boolean) {
    const moving = which.filter((c) => c.up > 0.5 !== up);
    if (moving.length)
      await run(calm() ? 0 : 0.4, (t) => {
        for (const c of moving) c.up = ease(up ? t : 1 - t);
      });
  }

  async function step(s: Step) {
    const at = placed();
    const pairs = s.swaps.map((swap) => ({ swap, pair: [at[swap.a], at[swap.b]] }));
    await run(
      stepSeconds(s),
      (t) => {
        for (const { swap, pair } of pairs)
          swapAt(swap, t, cups.length).forEach((p, i) => Object.assign(pair[i], p));
      },
      MAX_FRAME_S,
    );
  }

  const cupAt = (x: number, off = 0): Cup => ({
    id: ids++,
    x,
    z: 0,
    up: 0,
    off,
    kicked: false,
    coat: null,
    marked: false,
  });

  async function roll(ball: Ball, x: number, z: number, seconds: number) {
    const from = { x: ball.x, z: ball.z };
    await run(calm() ? 0 : seconds, (t) => {
      ball.x = mixed(from.x, x, ease(t));
      ball.z = mixed(from.z, z, ease(t));
    });
  }

  /** The cups slide to the middle of the row they make, `row` from left to right. */
  async function close(row: Cup[]) {
    const from = row.map((c) => c.x);
    await run(0.4, (t) =>
      row.forEach((c, i) => (c.x = mixed(from[i], placeX(i, row.length), ease(t)))),
    );
  }

  /** A surprise of Modo Fiesta (B7). */
  async function happen(moment: Moment) {
    const row = placed();
    if (moment.kind === "leave") {
      const [cup] = row.splice(moment.place, 1);
      cup.kicked = moment.kicked;
      await run(calm() ? 0 : 0.5, (t) => (cup.off = t));
      cups = cups.filter((c) => c.id !== cup.id);
      await close(row);
    } else if (moment.kind === "join") {
      // It comes in over its place, out of sight until the others have made room.
      cups.push(cupAt(placeX(moment.place, row.length + 1), 1));
      const cup = cups.at(-1)!;
      row.splice(moment.place, 0, cup);
      await close(row);
      await run(calm() ? 0 : 0.4, (t) => (cup.off = 1 - t * t));
    } else if (moment.kind === "paint") {
      row.forEach((c, i) => (c.coat = PALETTE[moment.colours[i]]));
      await run(calm() ? 0 : 0.5, () => {});
    } else {
      if (moment.kind === "beer") beer = true;
      else dark = moment.on;
      await run(calm() ? 0 : 0.7, () => {});
    }
  }

  const show: CupShow = {
    set(count, ball, most) {
      room = most;
      cups = Array.from({ length: count }, (_, i) => cupAt(placeX(i, count)));
      balls = [{ colour: ORANGE, holder: ball === null ? null : cups[ball].id, x: 0, z: 2.2 }];
      glass = beer = dark = false;
    },
    async present(places) {
      const under = places.map((p) => placed()[p]);
      await lift(under, true);
      for (const [i, cup] of under.slice(1).entries())
        balls.push({ colour: EXTRA_BALLS[i], holder: null, x: cup.x * 0.5, z: 4 });
      await Promise.all(
        balls.map(async (ball, i) => {
          if (ball.holder !== null) return;
          await roll(ball, under[i].x, 0, 0.6);
          ball.holder = under[i].id;
        }),
      );
      await run(0.5, () => {});
      await lift(cups, false);
    },
    async run({ steps }: Round, onMoment) {
      await lift(cups, false);
      for (const s of steps) {
        if (s.moment) {
          onMoment?.(s.moment);
          await happen(s.moment);
        }
        if (s.swaps.length) await step(s);
      }
    },
    mark(places) {
      placed().forEach((c, i) => (c.marked = places.includes(i)));
    },
    async reveal(choices, answers) {
      const row = placed();
      for (const c of cups) c.marked = false;
      await lift(
        choices.map((p) => row[p]),
        true,
      );
      await lift(
        answers.map((p) => row[p]),
        true,
      );
    },
    async tidy(steps) {
      const extras = balls.slice(1);
      if (extras.length) {
        const held = new Set(extras.map((b) => b.holder));
        await lift(
          cups.filter((c) => held.has(c.id)),
          true,
        );
        await Promise.all(
          extras.map((ball) => {
            const cup = cups.find((c) => c.id === ball.holder);
            [ball.x, ball.z, ball.holder] = [cup?.x ?? ball.x, 0, null];
            return roll(ball, ball.x, 4, 0.5);
          }),
        );
        balls = balls.slice(0, 1);
      }
      beer = dark = false;
      for (const c of cups) c.coat = null;
      if (extras.length || steps.length) await lift(cups, false);
      for (const { moment } of steps) if (moment) await happen(moment);
    },
    async turnTo(on) {
      glass = on;
      await run(calm() ? 0 : 0.3, () => {});
    },
    dispose() {
      alive = false;
    },
  };

  onMount(() => {
    onready(show);
    return () => show.dispose();
  });

  const left = (x: number) => `${(100 * (x + half)) / (2 * half)}%`;
  /** Farther back is higher on the screen, and under what is in front. */
  const place = (x: number, z: number) =>
    `left: ${left(x)}; bottom: calc(38% - ${z} * var(--unit) * 0.8); z-index: ${Math.round(50 + z * 10)};`;
  /** Where a cup's enamel is: up to show what is under it, or on its way off the table. */
  const enamel = ({ up, off, kicked, marked }: Cup) =>
    kicked
      ? `translate(${off * 300}%, ${-off * 500}%) rotate(${off * 700}deg)`
      : `translateY(${-105 * up - 700 * off - (marked ? 22 : 0)}%) rotate(${up * 8}deg)`;
</script>

{#snippet marble(colour: string)}<span class="ball" style="--ball: {colour}"></span>{/snippet}

<div class="flat" data-testid="flat-cups" style="--units: {2 * half}; --cup: {CUP_WIDTH}">
  {#if beer}<span class="beer"></span>{/if}
  {#each cups as cup (cup.id)}
    <button
      type="button"
      class="cup"
      class:glass
      style="{place(cup.x, cup.z)} --coat: {cup.coat ?? 'transparent'}"
      tabindex="-1"
      aria-hidden="true"
      data-x={cup.x.toFixed(2)}
      onclick={() => onTap(placed().findIndex((c) => c.id === cup.id))}
    >
      {#each balls as ball (ball.colour)}
        {#if ball.holder === cup.id && (glass || cup.up > 0)}{@render marble(ball.colour)}{/if}
      {/each}
      <span class="mug" class:marked={cup.marked} style="transform: {enamel(cup)}"></span>
    </button>
  {/each}
  {#each balls as ball (ball.colour)}
    {#if ball.holder === null}<span class="loose" style={place(ball.x, ball.z)}
        >{@render marble(ball.colour)}</span
      >{/if}
  {/each}
  {#if dark}<span class="dark"></span>{/if}
</div>

<style>
  .flat {
    container-type: size;
    position: absolute;
    inset: 12% 0 22%;
    --unit: min(100cqw / var(--units), 100cqh / 9);
    width: min(100%, calc(var(--units) * 3.6rem));
    margin-inline: auto;
  }
  /* The mat, as deep as the cups' paths need. */
  .flat::before {
    content: "";
    position: absolute;
    inset-inline: 0.25rem;
    bottom: calc(38% - 3.4 * var(--unit) * 0.8);
    height: calc(7 * var(--unit) * 0.8);
    border-radius: 1.5rem;
    background: radial-gradient(ellipse at 50% 40%, #236b39, #12482a 80%);
    box-shadow: 0 10px 24px rgb(0 0 0 / 0.5);
  }
  .cup,
  .loose {
    position: absolute;
    width: calc(var(--cup) * var(--unit));
    height: calc(1.9 * var(--unit));
    transform: translateX(-50%);
  }
  .mug {
    position: absolute;
    inset: 0;
    clip-path: polygon(18% 0, 82% 0, 96% 90%, 100% 90%, 100% 100%, 0 100%, 0 90%, 4% 90%);
    background:
      linear-gradient(color-mix(in srgb, var(--coat) 65%, transparent) 0 0),
      linear-gradient(#1e3a8a, #1e3a8a) bottom / 100% 10% no-repeat,
      linear-gradient(#1e3a8a, #1e3a8a) top / 100% 7% no-repeat,
      linear-gradient(90deg, #cfc6b2, #fffaf0 35%, #e9e0cd 60%, #a79d88);
  }
  /* The spilled beer, on the mat and under the cups. */
  .beer {
    position: absolute;
    inset-inline: 6%;
    bottom: calc(38% - 2.6 * var(--unit) * 0.8);
    height: calc(5.4 * var(--unit) * 0.8);
    border: 0.4rem dotted rgb(255 248 228 / 0.7);
    border-radius: 48% 52% 45% 55% / 55% 45% 60% 40%;
    background: rgb(226 146 22 / 0.6);
  }
  /* Dim, but the cups can still be followed. */
  .dark {
    position: absolute;
    inset: -30% -100vw;
    z-index: 100;
    background: rgb(4 2 8 / 0.72);
    pointer-events: none;
  }
  .glass .mug {
    opacity: 0.35;
  }
  .ball {
    position: absolute;
    bottom: 0;
    left: 50%;
    width: calc(0.8 * var(--unit));
    aspect-ratio: 1;
    border-radius: 50%;
    background:
      radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), transparent 45%), var(--ball);
    transform: translateX(-50%);
  }
</style>
