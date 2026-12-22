<script lang="ts">
  import { onMount } from "svelte";
  import { calm, ease } from "$lib/stage/ease";
  import { animate } from "./frames";
  import type { Round, Step } from "./game";
  import { CUP_WIDTH, GAP, MAX_FRAME_S, placeX, stepSeconds, swapAt } from "./motion";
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
  }
  let cups = $state<Cup[]>([]);
  /** The cup that holds the ball; null while it is still outside, at `out`. */
  let holder = $state<number | null>(null);
  let out = $state({ x: 0, z: 2.2 });
  let glass = $state(false);
  let half = $derived(placeX(cups.length - 1, cups.length) + GAP / 2);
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

  const show: CupShow = {
    set(count, ball) {
      cups = Array.from({ length: count }, (_, id) => ({ id, x: placeX(id, count), z: 0, up: 0 }));
      holder = ball;
      out = { x: 0, z: 2.2 };
      glass = false;
    },
    async present(place) {
      const cup = placed()[place];
      await lift([cup], true);
      if (holder === null) {
        await run(calm() ? 0 : 0.6, (t) => (out = { x: cup.x * ease(t), z: 2.2 * (1 - ease(t)) }));
        holder = cup.id;
      }
      await run(0.5, () => {});
      await lift(cups, false);
    },
    async run({ steps }: Round) {
      await lift(cups, false);
      for (const s of steps) await step(s);
    },
    async reveal(choice, ball) {
      await lift([placed()[choice]], true);
      if (choice !== ball) await lift([placed()[ball]], true);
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
</script>

{#snippet marble()}<span class="ball"></span>{/snippet}

<div class="flat" data-testid="flat-cups" style="--units: {2 * half}; --cup: {CUP_WIDTH}">
  {#each cups as cup (cup.id)}
    <button
      type="button"
      class="cup"
      class:glass
      style={place(cup.x, cup.z)}
      tabindex="-1"
      aria-hidden="true"
      data-x={cup.x.toFixed(2)}
      onclick={() => onTap(placed().findIndex((c) => c.id === cup.id))}
    >
      {#if holder === cup.id && (glass || cup.up > 0)}{@render marble()}{/if}
      <span class="mug" style="transform: translateY({-105 * cup.up}%) rotate({cup.up * 8}deg)"
      ></span>
    </button>
  {/each}
  {#if holder === null}<span class="loose" style={place(out.x, out.z)}>{@render marble()}</span
    >{/if}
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
      linear-gradient(#1e3a8a, #1e3a8a) bottom / 100% 10% no-repeat,
      linear-gradient(#1e3a8a, #1e3a8a) top / 100% 7% no-repeat,
      linear-gradient(90deg, #cfc6b2, #fffaf0 35%, #e9e0cd 60%, #a79d88);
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
    background: radial-gradient(circle at 35% 30%, #ffc48a, #ff8a1f 55%, #a84e05);
    transform: translateX(-50%);
  }
</style>
