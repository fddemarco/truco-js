<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import {
    BAR_W,
    columnOf,
    FRAME,
    HALF_D,
    HALF_W,
    LEFT,
    nearly,
    OFF_W,
    OFF_X,
    PITCH,
    pointAt,
    RIGHT,
    spotOf,
    THICK,
    turnTall,
    type Side,
  } from "./layout";
  import { BAR, OFF, type Checkers } from "./rules";
  import type { BoardTable } from "./show";

  // The board drawn flat: the table without WebGL, the lessons' and the examples' pictures.
  let {
    table,
    tall = false,
    onpoint,
    class: size = "w-full",
  }: {
    table: Pick<BoardTable, "sides" | "nearDark"> & Partial<BoardTable>;
    /** Standing on its end, for an upright phone. */
    tall?: boolean;
    /** A point was tapped, by the numbers of who is choosing. */
    onpoint?: (point: number) => void;
    class?: string;
  } = $props();

  const EDGE = FRAME + 0.05;
  const across = 2 * (HALF_D + EDGE);
  const box = $derived(
    tall
      ? `${-across / 2} ${LEFT} ${across} ${RIGHT - LEFT}`
      : `${LEFT} ${-across / 2} ${RIGHT - LEFT} ${across}`,
  );
  const at = (x: number, z: number) => turnTall(tall, x, z);
  /** A rectangle of the board, by its middle. */
  function rect(x: number, z: number, w: number, d: number) {
    const [cx, cy] = at(x, z);
    const [rw, rh] = at(w, d);
    return { x: cx - rw / 2, y: cy - rh / 2, width: rw, height: rh };
  }
  const POINTS = Array.from({ length: 24 }, (_, i) => i + 1);
  function triangle(point: number): string {
    const x = columnOf(point);
    const near = point <= 12 ? 1 : -1;
    return [
      at(x - PITCH / 2, near * HALF_D),
      at(x + PITCH / 2, near * HALF_D),
      at(x, near * 1.05),
    ]
      .map((p) => p.join(" "))
      .join("L");
  }

  interface Drawn {
    key: string;
    x: number;
    y: number;
    dark: boolean;
    edge: boolean;
  }
  /** A side's checkers. More than five on a point overlap, and the count is on the last. */
  function drawn(side: Side, checkers: Checkers): Drawn[] {
    const dark = (side === 0) === table.nearDark;
    return checkers.flatMap((n, point) =>
      Array.from({ length: n }, (_, i) => {
        const most = point === BAR ? 4 : 5;
        const over = point === OFF ? 1 : Math.max(1, (n - 1) / (most - 1));
        const [first, second] = [spotOf(side, point, 0), spotOf(side, point, 1)];
        const z = first.z + ((second.z - first.z) * i) / over;
        const [x, y] = at(first.x, z);
        return { key: `${side}.${point}.${i}`, x, y, dark, edge: point === OFF };
      }),
    );
  }
  const checkers = $derived([...drawn(0, table.sides[0]), ...drawn(1, table.sides[1])]);
  const counts = $derived(
    ([0, 1] as const).flatMap((side) =>
      table.sides[side].flatMap((n, point) => {
        const most = point === BAR ? 4 : 5;
        if (point === OFF || n <= most) return [];
        const [x, y] = at(spotOf(side, point, 0).x, spotOf(side, point, most - 1).z);
        return [{ x, y, n, dark: (side === 0) === table.nearDark }];
      }),
    ),
  );

  const choice = $derived(table.choice ?? null);
  /** The middle of the last checker on a point, or where the next one goes. */
  function top(point: number, next = false): [number, number] {
    const { side } = choice!;
    const n = table.sides[side][point] + (next ? 1 : 0);
    const { x, z } = spotOf(side, point, point === OFF ? 7 : Math.min(n, point === BAR ? 4 : 5) - 1);
    return at(x, z);
  }
  const lengthOf = (point: number) => {
    const { side } = choice!;
    const near = nearly(side, point);
    return { x: columnOf(near), z: (near <= 12 ? 1 : -1) * (HALF_D / 2 + 0.3) };
  };

  let svg: SVGSVGElement;
  function onclick(e: MouseEvent) {
    if (!onpoint || !choice) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse());
    const point = pointAt(choice.side, ...at(p.x, p.y));
    if (point !== null) onpoint(point);
  }
</script>

<!-- The page has a button for each choice, for the keyboard and screen readers. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<svg
  bind:this={svg}
  viewBox={box}
  class={size}
  role="img"
  aria-label={t("backgammon.board")}
  {onclick}
>
  <rect {...rect((LEFT + RIGHT) / 2, 0, RIGHT - LEFT, across)} rx="0.4" fill="#6d3118" />
  {#each [-1, 1] as half (half)}
    <rect {...rect((half * (HALF_W + BAR_W / 2)) / 2, 0, 6 * PITCH, 2 * HALF_D)} fill="#123c2a" />
    <rect {...rect(OFF_X, (half * HALF_D) / 2 + half * 0.1, OFF_W, HALF_D - 0.2)} fill="#3a1a0c" />
  {/each}
  {#each POINTS as point (point)}
    <path d="M{triangle(point)}Z" fill={point % 2 ? "#a13d2b" : "#d2a567"} />
    {@const [x, y] = at(columnOf(point), (point <= 12 ? 1 : -1) * (HALF_D + 0.22))}
    <text {x} y={y + 0.13} class="number">{point}</text>
  {/each}
  {#if choice}
    {#each choice.ends as end (end)}
      {#if end === OFF}
        <rect
          {...rect(OFF_X, (choice.side ? -1 : 1) * (HALF_D / 2 + 0.1), OFF_W, HALF_D - 0.2)}
          class="end"
          data-testid="end-{end}"
        />
      {:else}
        {@const { x, z } = lengthOf(end)}
        <rect {...rect(x, z, PITCH, HALF_D - 0.6)} class="end" data-testid="end-{end}" />
      {/if}
    {/each}
  {/if}
  {#each checkers as c (c.key)}
    {#if c.edge}
      {@const [w, h] = at(1, THICK)}
      <rect
        x={c.x - w / 2}
        y={c.y - h / 2}
        width={w}
        height={h}
        rx="0.08"
        class="checker"
        class:dark={c.dark}
      />
    {:else}
      <circle cx={c.x} cy={c.y} r="0.48" class="checker" class:dark={c.dark} />
      <circle cx={c.x} cy={c.y} r="0.31" class="ring" class:dark={c.dark} />
    {/if}
  {/each}
  {#each counts as { x, y, n, dark } (`${x}.${y}`)}
    <text {x} y={y + 0.2} class="count" class:dark>{n}</text>
  {/each}
  {#if choice}
    {#each choice.starts as start (start)}
      {@const [cx, cy] = top(start)}
      <circle
        {cx}
        {cy}
        r="0.5"
        class="start"
        class:picked={start === choice.picked}
        data-testid="start-{start}"
      />
    {/each}
    {#each choice.ends as end (end)}
      {#if end !== OFF}
        {@const [cx, cy] = top(end, true)}
        <circle {cx} {cy} r="0.42" class="landing" />
      {/if}
    {/each}
  {/if}
  {#if table.cube}
    {@const { value, owner } = table.cube}
    {@const [x, y] = at(0, owner === null ? 0 : owner ? -HALF_D + 0.55 : HALF_D - 0.55)}
    <rect x={x - 0.45} y={y - 0.45} width="0.9" height="0.9" rx="0.15" fill="#f4ead2" />
    <text {x} y={y + 0.2} class="count">{value === 1 ? 64 : value}</text>
  {/if}
</svg>

<style>
  .number {
    fill: #f3dfb6;
    font-size: 0.4px;
    font-weight: 700;
    text-anchor: middle;
  }
  .checker {
    fill: #f2e6cb;
    stroke: #8d7a55;
    stroke-width: 0.05;
  }
  .checker.dark {
    fill: #2c2320;
    stroke: #a08d7c;
  }
  .ring {
    fill: none;
    stroke: #bba87f;
    stroke-width: 0.05;
  }
  .ring.dark {
    stroke: #6e5c50;
  }
  .count {
    fill: #2c2320;
    font-size: 0.55px;
    font-weight: 800;
    text-anchor: middle;
  }
  .count.dark {
    fill: #f2e6cb;
  }
  .start {
    fill: none;
    stroke: #fcd34d;
    stroke-width: 0.09;
  }
  .start.picked {
    fill: rgb(252 211 77 / 0.35);
    stroke: #fff3c4;
    stroke-width: 0.14;
  }
  .end {
    fill: rgb(252 211 77 / 0.22);
  }
  .landing {
    fill: rgb(252 211 77 / 0.45);
    stroke: #fcd34d;
    stroke-width: 0.06;
    stroke-dasharray: 0.18 0.12;
  }
</style>
