<script lang="ts">
  import { i18n, t } from "$lib/i18n.svelte";
  import { isFree, shapeOf, type Pair, type Present, type Shape } from "./board";
  import type { Place } from "./layouts";
  import { faceName, faceSrc, type Face } from "./tiles";

  /**
   * The tiles in their stacks, seen from above and a little from the lower right: each layer
   * is drawn a step up and to the left of the one under it, so every tile shows its thickness
   * on its right and at the bottom. As big as the room there is: every size is a multiple of
   * `--u`, half a tile's width, worked out from the box around it.
   *
   * Without `onTap` it is a picture (the lessons' small boards).
   */
  interface Props {
    places: readonly Place[];
    faces: readonly Face[];
    present: Present;
    shape?: Shape;
    selected?: number | null;
    hint?: Pair | null;
    leaving?: readonly Pair[];
    refused?: { tile: number; n: number } | null;
    /** Dims the tiles that can't be taken. */
    assisted?: boolean;
    onTap?: (tile: number) => void;
    /** A fixed `--u`, for a board that doesn't fill a box. */
    unit?: string;
  }
  let {
    places,
    faces,
    present,
    shape = shapeOf(places),
    selected = null,
    hint = null,
    leaving = [],
    refused = null,
    assisted = false,
    onTap,
    unit,
  }: Props = $props();

  const width = $derived(Math.max(...places.map((p) => p.x)) + 2);
  const height = $derived(Math.max(...places.map((p) => p.y)) + 2);
  const layers = $derived(Math.max(...places.map((p) => p.z)) + 1);
  const goes = $derived(new Set(leaving.flat()));
  const free = $derived(places.map((_, i) => isFree(shape, present, i)));

  /** Higher layers over lower ones; in a layer, a tile over the ones to its left and above. */
  const order = (p: Place) => p.z * 100 + p.x + p.y;
</script>

<div
  class="board"
  style="--w: {width}; --h: {height}; --l: {layers}; {unit ? `--u: ${unit}` : ''}"
  data-testid="mahjong-board"
>
  {#each places as p, i (i)}
    {#if present[i] || goes.has(i)}
      {@const name = faceName(faces[i], i18n.locale)}
      {@const out = !present[i]}
      <svelte:element
        this={onTap ? "button" : "span"}
        role={onTap ? undefined : "img"}
        type={onTap ? "button" : undefined}
        class="tile"
        class:selected={selected === i}
        class:hinted={!out && (hint?.includes(i) ?? false)}
        class:dim={assisted && !out && !free[i]}
        class:out
        style="--x: {p.x}; --y: {p.y}; --z: {p.z}; z-index: {out ? 9000 : order(p)}"
        aria-label={onTap && !free[i] ? t("mahjong.tileBlocked", { tile: name }) : name}
        aria-pressed={onTap ? selected === i : undefined}
        aria-hidden={out || undefined}
        tabindex={onTap ? (free[i] ? 0 : -1) : undefined}
        data-tile={i}
        data-free={free[i]}
        onclick={onTap ? () => onTap(i) : undefined}
      >
        {#key refused?.tile === i ? refused.n : 0}
          <img
            src={faceSrc(faces[i], i18n.locale)}
            alt=""
            draggable="false"
            class:shake={refused?.tile === i}
          />
        {/key}
      </svelte:element>
    {/if}
  {/each}
</div>

<style>
  .board {
    /* A tile is 2u wide and 8/3 u tall (3:4), and a layer is as thick as --t. */
    --u: min(
      (100cqw - var(--pad-x, 0rem)) / (var(--w) + var(--l) * 0.26 + 0.3),
      (100cqh - var(--pad-y, 0rem)) / (var(--h) * 4 / 3 + var(--l) * 0.26 + 0.3)
    );
    --t: calc(var(--u) * 0.26);
    position: relative;
    flex: none;
    width: calc(var(--u) * var(--w) + var(--t) * var(--l));
    height: calc(var(--u) * var(--h) * 4 / 3 + var(--t) * var(--l));
  }
  .tile {
    position: absolute;
    left: calc(var(--u) * var(--x) + var(--t) * (var(--l) - 1 - var(--z)));
    top: calc(var(--u) * 4 / 3 * var(--y) + var(--t) * (var(--l) - 1 - var(--z)));
    width: calc(var(--u) * 2);
    height: calc(var(--u) * 8 / 3);
    display: block;
    padding: calc(var(--u) * 0.1);
    border-radius: calc(var(--u) * 0.24);
    background: linear-gradient(150deg, #fffaec, #f5ebd0);
    /* The ivory side, the green back under it, and the shadow on what is below. */
    box-shadow:
      inset 0 0 0 1px #d8c79c,
      calc(var(--t) * 0.3) calc(var(--t) * 0.3) 0 #dccb9d,
      calc(var(--t) * 0.6) calc(var(--t) * 0.6) 0 #cdb984,
      calc(var(--t) * 0.8) calc(var(--t) * 0.8) 0 #1f7a4d,
      var(--t) var(--t) 0 #14532d,
      calc(var(--t) * 1.7) calc(var(--t) * 1.8) calc(var(--t) * 1.2) rgb(8 20 10 / 0.5);
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  button.tile {
    cursor: pointer;
  }
  button.tile[data-free="false"] {
    cursor: default;
  }
  .tile img {
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .tile::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
  }
  .dim::after {
    background: rgb(52 38 18 / 0.36);
  }
  button.tile[data-free="true"]:hover::after {
    background: rgb(251 191 36 / 0.14);
  }
  .tile:focus-visible {
    outline: none;
  }
  .tile:focus-visible::after {
    box-shadow: 0 0 0 max(2px, var(--u) * 0.12) #fde68a;
  }
  /* Picked: lifted off its stack, in amber. */
  .selected {
    transform: translate(calc(var(--t) * -0.7), calc(var(--t) * -0.7));
  }
  .selected::after {
    background: rgb(251 191 36 / 0.24);
    box-shadow:
      inset 0 0 0 max(2px, var(--u) * 0.12) #f59e0b,
      0 0 calc(var(--u) * 0.5) rgb(251 191 36 / 0.8);
  }
  .hinted::after {
    background: rgb(56 189 248 / 0.2);
    box-shadow:
      inset 0 0 0 max(2px, var(--u) * 0.12) #0284c7,
      0 0 calc(var(--u) * 0.6) rgb(56 189 248 / 0.9);
    animation: pulse 0.9s ease-in-out infinite alternate;
  }
  .out {
    pointer-events: none;
    animation: out 0.32s ease-in forwards;
  }
  .shake {
    animation: shake 0.3s ease-in-out;
  }
  @keyframes pulse {
    to {
      opacity: 0.45;
    }
  }
  @keyframes out {
    30% {
      transform: translateY(calc(var(--u) * -0.5)) scale(1.12);
      opacity: 1;
    }
    to {
      transform: translateY(calc(var(--u) * -1.6)) scale(0.7);
      opacity: 0;
    }
  }
  @keyframes shake {
    25% {
      transform: translateX(-7%);
    }
    75% {
      transform: translateX(7%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .hinted::after,
    .shake {
      animation: none;
    }
    .out {
      animation: fade 0.2s linear forwards;
    }
    @keyframes fade {
      to {
        opacity: 0;
      }
    }
  }
</style>
