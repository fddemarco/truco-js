<script lang="ts">
  import { onMount } from "svelte";
  import { t } from "$lib/i18n.svelte";
  import { calm } from "$lib/stage/ease";
  import { cellName, cellsOf, colOf, onBoard, rowOf, SIDE } from "./board";
  import SeaChart from "./SeaChart.svelte";
  import {
    landsAt,
    volleyS,
    type Sea,
    type SeaAsks,
    type SeaShow,
    type SeaTable,
    type Side,
  } from "./show";
  import { boom, hit, splash } from "./sounds";
  import type { Ship, Shot } from "./types";

  // The two seas where there is no WebGL: the same promises as the 3D table (`show.ts`), drawn
  // flat. A shot is a mark that closes in on its cell, and tells what it did when it gets there.
  let {
    onready,
    asks,
    pace,
    names,
  }: {
    onready: (show: SeaShow) => void;
    asks: SeaAsks;
    pace: () => number;
    /** What each sea is called: the near one, and the rival's. */
    names: readonly [string, string];
  } = $props();

  const NONE: Sea = { ships: [], sunk: [], hits: [], water: [], clear: [] };
  let table = $state.raw<SeaTable>({
    seas: [NONE, NONE],
    placing: null,
    aimed: [],
    cursor: null,
    last: null,
    facing: 1,
  });
  /** The volley in the air: its cells, and how many have landed. */
  let volley = $state.raw<{ side: Side; shots: readonly Shot[]; landed: number } | null>(null);
  let timers: ReturnType<typeof setTimeout>[] = [];
  let land = () => {};

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    volley = null;
    land();
    land = () => {};
  }

  const show: SeaShow = {
    set(next) {
      stop();
      table = next;
    },
    fire(side, shots) {
      stop();
      volley = { side, shots, landed: calm() ? shots.length : 0 };
      boom();
      return new Promise((done) => {
        land = done;
        const after = (s: number, what: () => void) =>
          timers.push(setTimeout(what, 1000 * pace() * s));
        shots.forEach((shot, i) =>
          after(calm() ? 0 : landsAt(i), () => {
            if (volley) volley = { ...volley, landed: i + 1 };
            if (shot.result === "agua") splash();
            else hit();
          }),
        );
        after(volleyS(shots), () => {
          // What it did stays until the table comes with it.
          land = () => {};
          done();
        });
      });
    },
    dispose: stop,
  };
  onMount(() => {
    onready(show);
    return stop;
  });

  /** A sea with the shots of the volley that have landed on it. */
  function shown(side: Side): Sea {
    const sea = table.seas[side];
    if (volley?.side !== side) return sea;
    const down = volley.shots.slice(0, volley.landed);
    const sunk = down.flatMap((s) => (s.ship ? [s.ship] : []));
    const known = (list: readonly Ship[], ship: Ship) => list.some((s) => s.cell === ship.cell);
    return {
      ...sea,
      ships: [...sea.ships, ...sunk.filter((s) => !known(sea.ships, s))],
      sunk: [...sea.sunk, ...sunk],
      hits: [...sea.hits, ...down.filter((s) => s.result !== "agua").map((s) => s.cell)],
      water: [...sea.water, ...down.filter((s) => s.result === "agua").map((s) => s.cell)],
    };
  }
  const aimedAt = (side: Side) => {
    if (volley)
      return volley.side === side ? volley.shots.slice(volley.landed).map((s) => s.cell) : [];
    return side === 1 ? table.aimed : [];
  };

  // --- moving the ships ---------------------------------------------------------------------

  let water = $state<SVGRectElement>();
  let drag = $state.raw<{ i: number; grip: number; at: Ship; moved: boolean } | null>(null);

  function cellUnder(e: PointerEvent): [row: number, col: number] {
    const box = water!.getBoundingClientRect();
    const part = (at: number, from: number, size: number) => ((at - from) / (size || 1)) * SIDE;
    return [
      Math.floor(part(e.clientY, box.top, box.height)),
      Math.floor(part(e.clientX, box.left, box.width)),
    ];
  }
  function grab(e: PointerEvent, i: number) {
    const ship = table.seas[0].ships[i];
    const [row, col] = cellUnder(e);
    const cells = cellsOf(ship);
    const grip = Math.max(0, cells.indexOf(row * SIDE + col));
    drag = { i, grip, at: ship, moved: false };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  }
  function pull(e: PointerEvent) {
    if (!drag) return;
    const { kind, down } = drag.at;
    const [row, col] = cellUnder(e);
    const at = onBoard(kind, down, row - (down ? drag.grip : 0), col - (down ? 0 : drag.grip));
    if (at.cell !== drag.at.cell) drag = { ...drag, at, moved: true };
  }
  function drop() {
    if (!drag) return;
    const { i, grip, at, moved } = drag;
    drag = null;
    if (moved) asks.move(i, at);
    else asks.turn(i, cellsOf(at)[grip]);
  }
  const own = $derived.by(() => {
    const sea = shown(0);
    if (!drag) return sea;
    return { ...sea, ships: sea.ships.map((s, i) => (i === drag!.i ? drag!.at : s)) };
  });
</script>

<div class="seas" data-testid="flat-seas">
  {#each [0, 1] as const as side (side)}
    <div class="box" class:away={table.facing !== side}>
      <SeaChart
        sea={side ? shown(1) : own}
        label={names[side]}
        aimed={aimedAt(side)}
        last={!volley && table.last?.side === side ? table.last.cells : []}
        cursor={side ? table.cursor : null}
        bad={!side && drag && !asks.fits(drag.i, drag.at) ? drag.i : null}
      >
        {#if side}
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          {#each { length: SIDE * SIDE }, cell (cell)}
            <!-- The arrow keys move over the cells, so Tab doesn't stop at a hundred of them. -->
            <rect
              class="tap"
              x={colOf(cell) * 10}
              y={rowOf(cell) * 10}
              width="10"
              height="10"
              role="button"
              tabindex="-1"
              aria-label={cellName(cell)}
              onclick={() => asks.aim(cell)}
            />
          {/each}
        {:else}
          <rect bind:this={water} class="under" width="100" height="100" />
          {#if table.placing}
            {#each table.seas[0].ships as ship, i (i)}
              {@const at = drag?.i === i ? drag.at : ship}
              {@const long = cellsOf(at).length * 10}
              <rect
                class="grab"
                class:picked={table.placing.picked === i}
                x={colOf(at.cell) * 10}
                y={rowOf(at.cell) * 10}
                width={at.down ? 10 : long}
                height={at.down ? long : 10}
                rx="2"
                role="button"
                tabindex="-1"
                aria-label="{t(`naval.ship.${ship.kind}`)} {cellName(ship.cell)}"
                onpointerdown={(e) => grab(e, i)}
                onpointermove={pull}
                onpointerup={drop}
                onpointercancel={() => (drag = null)}
              />
            {/each}
          {/if}
        {/if}
      </SeaChart>
    </div>
  {/each}
</div>

<style>
  .seas {
    display: flex;
    width: 100%;
    height: 100%;
    min-height: 0;
    align-items: center;
    justify-content: center;
    gap: 2%;
  }
  .box {
    display: grid;
    flex: 0 1 auto;
    align-items: center;
    height: 100%;
    max-width: 49%;
    aspect-ratio: 1;
  }
  .tap,
  .under {
    fill: transparent;
  }
  /* The keys have their own cursor. */
  .tap,
  .grab {
    outline: none;
  }
  .tap {
    cursor: crosshair;
  }
  .under {
    pointer-events: none;
  }
  .tap:hover {
    fill: rgb(253 230 138 / 0.18);
  }
  .grab {
    fill: transparent;
    cursor: grab;
    touch-action: none;
  }
  .grab.picked {
    stroke: #fde68a;
    stroke-width: 0.9;
  }
  /* Both don't fit in an upright window: the one that matters now. */
  @media (orientation: portrait) {
    .box {
      width: 100%;
      height: auto;
      max-width: 40rem;
    }
    .box.away {
      display: none;
    }
  }
</style>
