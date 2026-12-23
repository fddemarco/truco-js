<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "$lib/i18n.svelte";
  import DieFace from "$lib/stage/dice/DieFace.svelte";
  import { calm, clamp, ease } from "$lib/stage/ease";
  import { chime, knock } from "$lib/stage/knock";
  import Board from "./Board.svelte";
  import { offerAt, spotOf, turned, wayOf, type Offer, type Spot } from "./board";
  import { CASA, type Side } from "./rules";
  import {
    between,
    EATEN_S,
    HOP_S,
    rollLeft,
    type Hop,
    type LudoAsks,
    type LudoShow,
  } from "./show";

  // The board and the die where there is no WebGL: the same promises as the 3D table
  // (`show.ts`), drawn flat. The faces that flicker while the die rolls mean nothing: the
  // server's comes last.
  let { onready, home, pick, throwIt, pace }: { onready: (show: LudoShow) => void } & LudoAsks =
    $props();

  let sides = $state.raw<readonly Side[]>([]);
  let offers = $state.raw<readonly Offer[]>([]);
  let hinted = $state<number | null>(null);
  let die = $state(6);
  let turning = $state(false);
  let walking = $state.raw<{ seat: number; token: number; at: Spot } | null>(null);
  let started: number | null = null;
  let flicker: ReturnType<typeof setInterval> | undefined;
  let frame = 0;
  let turn = 0; // a newer picture stops the one being played

  function stop() {
    turn++;
    clearInterval(flicker);
    cancelAnimationFrame(frame);
    [turning, walking, started] = [false, null, null];
  }

  /** `step` gets the seconds gone, until `seconds`; false if something newer came. */
  function play(seconds: number, step: (time: number) => void): Promise<boolean> {
    const mine = turn;
    const from = performance.now();
    return new Promise((done) => {
      const tick = () => {
        if (mine !== turn) return done(false);
        const time = (performance.now() - from) / 1000 / pace();
        step(Math.min(time, seconds));
        if (time >= seconds) return done(true);
        frame = requestAnimationFrame(tick);
      };
      tick();
    });
  }

  const put = (seat: number, token: number, step: number) =>
    (sides = sides.map((s, i) =>
      i === seat ? { ...s, tokens: s.tokens.map((x, j) => (j === token ? step : x)) } : s,
    ));

  const show: LudoShow = {
    set(next, number) {
      stop();
      sides = next;
      if (number) die = number;
    },
    offer(list, hint) {
      [offers, hinted] = [list, hint];
    },
    shake() {
      stop();
      [started, turning] = [performance.now(), true];
      if (calm()) return;
      flicker = setInterval(() => {
        die = 1 + Math.floor(Math.random() * 6);
        knock({ pitch: 1300, volume: 0.12 });
      }, 90);
    },
    async roll({ die: number }) {
      if (started === null) show.shake();
      const since = (performance.now() - started!) / 1000 / pace();
      if (calm() || (await play(rollLeft(since) - 0.05, () => {}))) {
        stop();
        die = number;
      }
    },
    async move({ seat, token, start, end, eaten }: Hop) {
      stop();
      const near = (spot: Spot) => turned(spot, -home);
      if (!calm()) {
        const way = wayOf(sides[seat].arm, start, end, token).map(near);
        let on = 0;
        const walked = await play((end - start) * HOP_S, (time) => {
          const i = Math.min(Math.floor(time / HOP_S), way.length - 2);
          if (i !== on) knock({ pitch: 700, volume: 0.25 });
          on = i;
          const spot = between(way[i], way[i + 1], ease(clamp(time / HOP_S - i, 0, 1)));
          walking = { seat, token, at: spot };
        });
        if (!walked) return;
      }
      put(seat, token, end);
      walking = null;
      knock({ pitch: 500, volume: 0.4 });
      for (const e of eaten) {
        const { arm } = sides[e.seat];
        const [from, to] = [spotOf(arm, e.start), spotOf(arm, CASA, e.token)].map(near);
        knock({ pitch: 260, volume: 0.6, length: 0.12 });
        const back =
          calm() ||
          play(EATEN_S / eaten.length, (time) => {
            const k = ease((time * eaten.length) / EATEN_S);
            walking = { seat: e.seat, token: e.token, at: between(from, to, k) };
          });
        if (!(await back)) return;
        put(e.seat, e.token, CASA);
        walking = null;
      }
    },
    cheer: () => chime([900, 1200, 1500, 1900, 2400], 0.12),
    dispose: stop,
  };

  onMount(() => {
    onready(show);
    return stop;
  });

  function tap(at: Spot) {
    const offer = offerAt(offers, at);
    if (offer) pick(offer.token);
  }
</script>

<div class="flat" data-testid="flat-ludo">
  <div class="board"><Board {sides} {home} {offers} {hinted} {walking} onpointerup={tap} /></div>
  <button
    type="button"
    class="die"
    class:turning
    aria-label={t("ludo.die", { n: die })}
    aria-busy={turning}
    onclick={() => throwIt()}><DieFace n={die} class="w-full" /></button
  >
</div>

<style>
  .flat {
    display: grid;
    width: 100%;
    height: 100%;
    min-height: 0;
    grid-template-rows: minmax(0, 1fr) auto;
    justify-items: center;
    align-items: center;
    gap: 0.75rem;
  }
  .board {
    aspect-ratio: 1;
    max-width: 100%;
    height: min(100%, 100vw - 1rem);
    border: 0.5rem solid #5e3015;
    border-radius: 0.8rem;
    overflow: hidden;
    box-shadow: 0 10px 30px rgb(0 0 0 / 0.5);
  }
  .die {
    width: 3.5rem;
    border-radius: 22%;
    filter: drop-shadow(0 4px 5px rgb(0 0 0 / 0.5));
  }
  .die:focus-visible {
    outline: 3px solid #fde68a;
    outline-offset: 3px;
  }
  @media (orientation: landscape) {
    .flat {
      grid-template: minmax(0, 1fr) / auto auto;
      justify-content: center;
      gap: 1.5rem;
    }
    .board {
      height: 100%;
    }
    .die {
      width: 4.5rem;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .turning {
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
