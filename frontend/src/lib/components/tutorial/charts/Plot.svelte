<script lang="ts" module>
  /** The charts' colours: each move keeps the hue of its button at the table (quiero violet, no
   * quiero teal, a canto amber), in a step that reads on the dark plot; `quiet` is the gray of
   * doing nothing. */
  export const INK = {
    quiero: "#8b5cf6",
    noQuiero: "#0d9488",
    canto: "#c98500",
    quiet: "#a8a29e",
  } as const;

  export type Point = [x: number, y: number];
  export type Line = { name: string; color: string; points: Point[] };
  /** A wash over the part of the plot where a move is the best one. */
  export type Region = { name: string; color: string; points: Point[]; label?: Point };
  /** A threshold: a dashed line across the plot, with its name (over its right end, or under its
   * left one). */
  export type Rule = { axis: "x" | "y"; at: number; label: string; below?: boolean };
</script>

<script lang="ts">
  import type { Snippet } from "svelte";
  import CriticalPoints, { type Critical } from "./CriticalPoints.svelte";

  /**
   * The frame every lesson chart is drawn in: axes, washes, lines, thresholds and a marker for
   * the critical points (numbered, each explained under the plot) and the reader's situation, which a tap or a drag on the plot moves (the sliders under the chart
   * do the same from the keyboard). It draws at the width it gets, so text keeps its size on a
   * phone.
   */
  let {
    label,
    x,
    y,
    xTicks,
    yTicks,
    xName,
    yName,
    lines = [],
    regions = [],
    rules = [],
    marker,
    dots = [],
    points = [],
    onpick,
    height = 220,
    children,
  }: {
    label: string;
    x: [number, number];
    y: [number, number];
    xTicks: { at: number; text: string }[];
    yTicks: { at: number; text: string }[];
    xName: string;
    yName: string;
    lines?: Line[];
    regions?: Region[];
    rules?: Rule[];
    /** Where the reader stands on the x axis (and the y one, on a map). */
    marker: { x: number; y?: number };
    dots?: { x: number; y: number; color: string }[];
    points?: Critical[];
    onpick?: (x: number, y: number) => void;
    height?: number;
    /** The controls and the verdict, between the plot and its critical points. */
    children?: Snippet;
  } = $props();

  let measured = $state(0);
  const width = $derived(measured || 480);
  const box = $derived({ left: 42, right: width - 18, top: 26, bottom: height - 36 });
  const px = $derived(
    (v: number) => box.left + ((v - x[0]) / (x[1] - x[0])) * (box.right - box.left),
  );
  const py = $derived(
    (v: number) => box.bottom - ((v - y[0]) / (y[1] - y[0])) * (box.bottom - box.top),
  );
  const path = (points: Point[]) =>
    points.map(([a, b], i) => `${i ? "L" : "M"}${px(a).toFixed(1)} ${py(b).toFixed(1)}`).join("");

  let dragging = false;
  function pick(e: PointerEvent) {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect();
    const clamp = (v: number, [lo, hi]: [number, number]) => Math.min(hi, Math.max(lo, v));
    const at = (e.clientX - r.left - box.left) / (box.right - box.left);
    const up = (box.bottom - (e.clientY - r.top)) / (box.bottom - box.top);
    onpick?.(clamp(x[0] + at * (x[1] - x[0]), x), clamp(y[0] + up * (y[1] - y[0]), y));
  }
  // A threshold's name goes on the side with more room.
  const flips = (at: number) => px(at) > (box.left + box.right) / 2;
</script>

<div bind:clientWidth={measured} class="w-full">
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <svg
    {width}
    {height}
    viewBox="0 0 {width} {height}"
    role="img"
    aria-label={label}
    class="block w-full cursor-crosshair touch-pan-y select-none"
    onpointerdown={(e) => {
      dragging = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pick(e);
    }}
    onpointermove={(e) => dragging && pick(e)}
    onpointerup={() => (dragging = false)}
    onpointercancel={() => (dragging = false)}
  >
    {#each regions as r (r.name)}
      <path d="{path(r.points)}Z" fill={r.color} opacity="0.22" />
    {/each}
    {#each yTicks as tick (tick.at)}
      <line class="grid-line" x1={box.left} x2={box.right} y1={py(tick.at)} y2={py(tick.at)} />
      <text class="tick" x={box.left - 6} y={py(tick.at) + 3.5} text-anchor="end">{tick.text}</text>
    {/each}
    {#each xTicks as tick (tick.at)}
      <text class="tick" x={px(tick.at)} y={box.bottom + 14} text-anchor="middle">{tick.text}</text>
    {/each}
    <text class="axis" x={box.right} y={height - 6} text-anchor="end">{xName}</text>
    <text class="axis" x="2" y="11">{yName}</text>

    {#each rules as rule (rule.axis + rule.label)}
      {#if rule.axis === "x"}
        <line class="rule" x1={px(rule.at)} x2={px(rule.at)} y1={box.top} y2={box.bottom} />
        <text
          class="rule-name"
          x={px(rule.at) + (flips(rule.at) ? -5 : 5)}
          y={box.top + 11}
          text-anchor={flips(rule.at) ? "end" : "start"}>{rule.label}</text
        >
      {:else}
        <line class="rule" x1={box.left} x2={box.right} y1={py(rule.at)} y2={py(rule.at)} />
        <text
          class="rule-name"
          x={rule.below ? box.left + 5 : box.right - 4}
          y={py(rule.at) + (rule.below ? 14 : -5)}
          text-anchor={rule.below ? "start" : "end"}>{rule.label}</text
        >
      {/if}
    {/each}
    {#each regions as r (r.name)}
      {#if r.label}
        <text class="region-name" x={px(r.label[0])} y={py(r.label[1])} text-anchor="middle"
          >{r.name}</text
        >
      {/if}
    {/each}
    {#each lines as line (line.name)}
      <path
        d={path(line.points)}
        fill="none"
        stroke={line.color}
        stroke-width="2.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    {/each}

    <line class="here" x1={px(marker.x)} x2={px(marker.x)} y1={box.top} y2={box.bottom} />
    {#if marker.y !== undefined}
      <line class="here" x1={box.left} x2={box.right} y1={py(marker.y)} y2={py(marker.y)} />
      <circle class="dot" cx={px(marker.x)} cy={py(marker.y)} r="7" fill="#fb7185" />
    {/if}
    {#each dots as dot, i (i)}
      <circle class="dot" cx={px(dot.x)} cy={py(dot.y)} r="5.5" fill={dot.color} />
    {/each}
    {#each points as point, i (i)}
      <circle class="dot" cx={px(point.x)} cy={py(point.y)} r="9" fill="#fef3c7" />
      <text class="number" x={px(point.x)} y={py(point.y) + 4} text-anchor="middle">{i + 1}</text>
    {/each}
  </svg>
</div>

{#if lines.length > 1}
  <ul class="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-amber-50/90">
    {#each lines.filter((line) => line.name) as line (line.name)}
      <li class="flex items-center gap-1.5">
        <span class="h-[3px] w-4 rounded-full" style="background: {line.color}" aria-hidden="true"
        ></span>{line.name}
      </li>
    {/each}
  </ul>
{/if}

<div class="mt-2 space-y-2">
  {@render children?.()}
  <CriticalPoints {points} onpick={onpick && ((i) => onpick(points[i].x, points[i].y))} />
</div>

<style>
  text {
    font-size: 11px;
    fill: color-mix(in srgb, var(--table-ink) 75%, transparent);
    pointer-events: none;
  }
  .axis {
    fill: color-mix(in srgb, var(--table-ink) 90%, transparent);
  }
  .rule-name,
  .region-name {
    fill: #fef3c7;
    font-weight: 700;
    paint-order: stroke;
    stroke: rgb(28 17 9 / 0.85);
    stroke-width: 3px;
  }
  .region-name {
    font-size: 13px;
  }
  .number {
    font-size: 12px;
    font-weight: 900;
    fill: #451a03;
  }
  .grid-line {
    stroke: color-mix(in srgb, var(--table-ink) 14%, transparent);
  }
  .rule {
    stroke: color-mix(in srgb, var(--table-ink) 85%, transparent);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }
  .here {
    stroke: color-mix(in srgb, var(--table-ink) 60%, transparent);
  }
  .dot {
    stroke: #1c1109;
    stroke-width: 2;
  }
</style>
