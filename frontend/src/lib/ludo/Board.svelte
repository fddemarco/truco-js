<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { COLOURS, HALF, INK, placed, print, type Offer, type Spot } from "./board";
  import type { Side } from "./rules";

  // The board and its tokens, drawn flat: the table without WebGL and the lessons' pictures.
  let {
    sides,
    home = 0,
    offers = [],
    hinted = null,
    walking = null,
    onpointerup,
    crop,
  }: {
    sides: readonly Side[];
    home?: number;
    offers?: readonly Offer[];
    hinted?: number | null;
    /** A token on its way: drawn there, over the others. */
    walking?: { seat: number; token: number; at: Spot } | null;
    onpointerup?: (at: Spot) => void;
    /** Only this part of the board: its middle and its half sides. */
    crop?: { at: Spot; w: number; h: number };
  } = $props();

  const shapes = $derived(print(home));
  const tokens = $derived.by(() => {
    const all = placed(sides, home).map((p) =>
      walking && walking.seat === p.seat && walking.token === p.token
        ? { ...p, at: walking.at, size: 1.1, on: true }
        : { ...p, on: false },
    );
    // The nearer ones over the ones behind.
    return all.sort((a, b) => Number(a.on) - Number(b.on) || a.at[1] - b.at[1]);
  });
  const box = $derived(
    crop
      ? [crop.at[0] - crop.w, crop.at[1] - crop.h, 2 * crop.w, 2 * crop.h]
      : [-HALF - 0.1, -HALF - 0.1, 2 * HALF + 0.2, 2 * HALF + 0.2],
  );
  const points = (list: readonly Spot[]) => list.map((p) => p.join(",")).join(" ");

  function tap(e: PointerEvent & { currentTarget: SVGSVGElement }) {
    const m = e.currentTarget.getScreenCTM()?.inverse();
    if (!m || !onpointerup) return;
    const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    onpointerup([x, y]);
  }
</script>

<svg
  viewBox={box.join(" ")}
  role="img"
  aria-label={t("ludo.board")}
  onpointerup={onpointerup && tap}
  data-testid="ludo-board"
>
  {#each shapes as s, i (i)}
    {#if s.kind === "poly"}
      <polygon points={points(s.points)} fill={s.fill} />
    {:else}
      <circle cx={s.at[0]} cy={s.at[1]} r={s.r} fill={s.fill} />
    {/if}
  {/each}
  {#each offers as o (o.token)}
    {@const [x, y] = o.to}
    {@const [r, wide] = [o.eats ? 0.44 : 0.31, hinted === o.token ? 0.2 : 0.13]}
    <circle cx={x} cy={y} {r} fill="none" stroke={INK} stroke-width={wide + 0.1} />
    <circle
      class="to"
      cx={x}
      cy={y}
      {r}
      fill="none"
      stroke={o.eats ? "#f43f5e" : "#fde047"}
      stroke-width={wide}
    />
  {/each}
  {#each tokens as p (`${p.seat}.${p.token}`)}
    {@const offer = offers.find((o) => o.seat === p.seat && o.token === p.token)}
    <g
      class="token"
      class:walking={p.on}
      transform="translate({p.at[0]} {p.at[1]}) scale({p.size})"
      data-token="{p.seat}.{p.token}"
    >
      {#if offer}
        <circle
          r={hinted === p.token ? 0.56 : 0.5}
          fill={hinted === p.token ? "#fef3c7" : "none"}
          stroke={INK}
          stroke-width="0.24"
        />
        <circle
          r={hinted === p.token ? 0.56 : 0.5}
          fill="none"
          stroke={hinted === p.token ? "#fff" : "#fde047"}
          stroke-width="0.14"
        />
      {/if}
      <ellipse cx="0.04" cy="0.1" rx="0.37" ry="0.33" fill="rgb(0 0 0 / 0.35)" />
      <circle r="0.35" fill={COLOURS[sides[p.seat].arm]} stroke={INK} stroke-width="0.06" />
      <circle cy="-0.09" r="0.19" fill="rgb(255 255 255 / 0.4)" />
    </g>
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    touch-action: manipulation;
  }
</style>
