<script lang="ts" generics="P extends { id: string | number; cell: number }">
  import { tick, type Snippet } from "svelte";
  import { fade } from "svelte/transition";
  import {
    cellAt,
    CELLS,
    cellName,
    colOf,
    fileOf,
    isDark,
    rankOf,
    rowOf,
    SIDE,
    turnedCell,
  } from "./cells";
  import { MARKS, type Marks } from "./marks";

  // The board of eight by eight. It knows no rules (CheckersTable has them from the server): it draws
  // the squares, the marks and the pieces it is given, and says which cell was picked or where a
  // piece was dropped. It fills its parent's width. Cells are numbers (cells.ts).
  let {
    pieces,
    piece,
    marks = {},
    flipped = false,
    still = false,
    coords = true,
    slide = 220,
    name,
    label = cellName,
    movable = () => false,
    onpick = () => {},
    onlift = () => {},
    ondrop,
  }: {
    /** What stands on the board. A piece slides when its cell changes and fades when it goes. */
    pieces: readonly P[];
    /** How one is drawn, in a square box. */
    piece: Snippet<[P]>;
    marks?: Marks;
    /** Seen from the other player's side. */
    flipped?: boolean;
    /** A picture: nothing to tap or focus. */
    still?: boolean;
    coords?: boolean;
    /** How long a piece takes from cell to cell, in ms. */
    slide?: number;
    /** What the board is, for a screen reader. */
    name: string;
    label?: (cell: number) => string;
    /** The cells whose piece can be dragged. */
    movable?: (cell: number) => boolean;
    /** Any cell was tapped (or Enter pressed on it), whatever is on it. */
    onpick?: (cell: number) => void;
    /** A piece starts to be dragged. */
    onlift?: (cell: number) => void;
    /** It was let go over another cell. The piece waits there for a promise; then it stands
     * wherever `pieces` says. */
    ondrop?: (from: number, to: number) => void | Promise<unknown>;
  } = $props();

  const places = Array.from({ length: CELLS }, (_, i) => i);
  const marksOf = $derived.by(() => {
    const out = new Map<number, string>();
    for (const mark of MARKS)
      for (const cell of marks[mark] ?? []) out.set(cell, `${out.get(cell) ?? ""} ${mark}`);
    return out;
  });

  let board = $state<HTMLElement>();

  // --- dragging -----------------------------------------------------------------------------

  const FAR = 6; // px a finger moves before a tap becomes a drag

  type Held = { id: P["id"]; from: number; x: number; y: number };
  /** The piece in the hand: where its middle is, in cells from the top left as drawn. */
  let held = $state.raw<Held | null>(null);
  /** The piece just put down: it is there already, so it doesn't slide. */
  let put = $state.raw<P["id"] | null>(null);
  let down: { pointer: number; cell: number; x: number; y: number } | null = null;
  let dragged = false; // the click that ends a drag isn't a tap

  function under(e: PointerEvent): { x: number; y: number; cell: number | null } {
    const box = board!.getBoundingClientRect();
    const x = ((e.clientX - box.left) / (box.width || 1)) * SIDE;
    const y = ((e.clientY - box.top) / (box.height || 1)) * SIDE;
    const at = cellAt(Math.floor(y), Math.floor(x));
    return { x, y, cell: at === null ? null : turnedCell(at, flipped) };
  }
  function onpointerdown(e: PointerEvent) {
    dragged = false;
    if (still || !ondrop || held || !e.isPrimary || e.button !== 0) return;
    const { cell } = under(e);
    if (cell !== null && movable(cell))
      down = { pointer: e.pointerId, cell, x: e.clientX, y: e.clientY };
  }
  function onpointermove(e: PointerEvent) {
    if (!down || e.pointerId !== down.pointer) return;
    const { x, y } = under(e);
    if (held) held = { ...held, x, y };
    else if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > FAR) {
      const from = down.cell;
      const lifted = pieces.find((p) => p.cell === from);
      if (!lifted) return;
      board!.setPointerCapture?.(e.pointerId);
      dragged = true;
      held = { id: lifted.id, from, x, y };
      onlift(from);
    }
  }
  async function onpointerup(e: PointerEvent) {
    if (!down || e.pointerId !== down.pointer) return;
    down = null;
    if (!held) return;
    const { id, from } = held;
    const { cell: to } = under(e);
    if (to !== null && to !== from) {
      const at = turnedCell(to, flipped);
      held = { ...held, x: colOf(at) + 0.5, y: rowOf(at) + 0.5 };
      const wait = ondrop?.(from, to);
      if (wait) await wait.catch(() => {});
      await tick();
      if (pieces.find((p) => p.id === id)?.cell === to) put = id;
    }
    held = null;
    if (put !== null) requestAnimationFrame(() => requestAnimationFrame(() => (put = null)));
  }
  function onpointercancel() {
    [down, held] = [null, null];
  }
  const pick = (cell: number) => {
    if (dragged) dragged = false;
    else onpick(cell);
  };

  // --- keys ---------------------------------------------------------------------------------

  /** The one cell Tab stops at; the arrows go on from it. */
  let cursor = $state(52);
  const ARROWS: Record<string, readonly [number, number]> = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };
  function onkeydown(e: KeyboardEvent) {
    const way = ARROWS[e.key];
    if (still || !way || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const on = document.activeElement;
    const here = on !== null && board!.contains(on);
    // From anywhere that has no use for the arrows, they come to the board.
    if (!here && on !== null && on !== document.body) return;
    if (!here && document.querySelector("dialog[open], [role=dialog]")) return;
    if (here) {
      const at = turnedCell(cursor, flipped);
      const next = cellAt(rowOf(at) + way[0], colOf(at) + way[1]);
      if (next !== null) cursor = turnedCell(next, flipped);
    }
    e.preventDefault();
    board!.querySelector<HTMLElement>(`[data-cell="${cursor}"]`)?.focus();
  }

  const at = (cell: number) => {
    const place = turnedCell(cell, flipped);
    return `translate(${colOf(place) * 100}%, ${rowOf(place) * 100}%)`;
  };
</script>

<svelte:window {onkeydown} />

<div class="rim">
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions: the cells in it are buttons;
       these only add dragging -->
  <div
    class="board"
    class:still
    class:holding={held}
    role={still ? "img" : "group"}
    aria-label={name}
    style:--slide="{slide}ms"
    bind:this={board}
    {onpointerdown}
    {onpointermove}
    {onpointerup}
    {onpointercancel}
  >
    <div class="cells">
      {#each places as place (place)}
        {@const cell = turnedCell(place, flipped)}
        {@const look = `cell ${isDark(cell) ? "dark" : "light"}${marksOf.get(cell) ?? ""}`}
        {#snippet inside()}
          {#if coords && colOf(place) === 0}<i class="rank">{rankOf(cell)}</i>{/if}
          {#if coords && rowOf(place) === SIDE - 1}<i class="file">{fileOf(cell)}</i>{/if}
        {/snippet}
        {#if still}
          <div class={look} data-cell={cell}>{@render inside()}</div>
        {:else}
          <button
            type="button"
            class={look}
            class:movable={movable(cell)}
            data-cell={cell}
            aria-label={label(cell)}
            tabindex={cell === cursor ? 0 : -1}
            onfocus={() => (cursor = cell)}
            onclick={() => pick(cell)}>{@render inside()}</button
          >
        {/if}
      {/each}
    </div>
    <div class="pieces" aria-hidden="true">
      {#each pieces as p (p.id)}
        {@const own = held?.id === p.id ? held : null}
        <div
          class="piece"
          class:held={own}
          class:put={put === p.id}
          data-piece={p.id}
          data-at={p.cell}
          style:transform={own
            ? `translate(${(own.x - 0.5) * 100}%, ${(own.y - 0.5) * 100}%)`
            : at(p.cell)}
          out:fade={{ duration: slide }}
        >
          <div class="drawing">{@render piece(p)}</div>
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .rim {
    width: 100%;
    padding: 1.6%;
    border-radius: 0.6rem;
    background:
      linear-gradient(rgb(30 14 5 / 0.35), rgb(12 5 1 / 0.6)),
      url("/ui/wood-grain.webp") center / 24rem,
      #3a2414;
    box-shadow:
      inset 0 1px 0 rgb(255 226 176 / 0.25),
      inset 0 -2px 3px rgb(0 0 0 / 0.5),
      0 0.6rem 1.6rem rgb(0 0 0 / 0.55);
  }
  .board {
    position: relative;
    container-type: inline-size;
    aspect-ratio: 1;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
  .board:not(.still) {
    touch-action: none;
  }
  .cells {
    display: grid;
    width: 100%;
    height: 100%;
    grid-template: repeat(8, 1fr) / repeat(8, 1fr);
    background: url("/ui/wood-grain.webp") center / 20rem;
    box-shadow: 0 0 0 1px rgb(20 9 2 / 0.7);
  }
  .cell {
    position: relative;
    min-width: 0;
    min-height: 0;
    padding: 0;
    cursor: default;
  }
  .light {
    --ink: #7a4b27;
    background: rgb(236 210 168 / 0.93);
  }
  .dark {
    --ink: #edd5ac;
    background: rgb(148 95 55 / 0.86);
  }
  .movable {
    cursor: grab;
  }
  .holding .cell {
    cursor: grabbing;
  }
  .cell i {
    position: absolute;
    color: var(--ink);
    font-size: clamp(0.5rem, 2.5cqw, 0.95rem);
    font-style: normal;
    font-weight: 700;
    line-height: 1;
    pointer-events: none;
  }
  .rank {
    top: 5%;
    left: 5%;
  }
  .file {
    right: 6%;
    bottom: 5%;
  }

  /* Marks: a wash for what happened, a shape for what can be done, so no two rely on colour. */
  .cell::before,
  .cell::after {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .last::before {
    background: rgb(250 204 21 / 0.38);
    content: "";
  }
  .can::before {
    box-shadow: inset 0 0 0 0.7cqw rgb(253 224 71 / 0.85);
    content: "";
  }
  .hint::before {
    background: rgb(56 189 248 / 0.4);
    box-shadow: inset 0 0 0 0.6cqw #0ea5e9;
    content: "";
  }
  .selected::before {
    background: rgb(101 163 13 / 0.6);
    content: "";
  }
  .target::after {
    inset: 34%;
    border-radius: 50%;
    background: rgb(254 243 199 / 0.8);
    content: "";
  }
  .capture::after {
    inset: 3%;
    border: 0.85cqw solid rgb(254 243 199 / 0.85);
    border-radius: 50%;
    background: none;
    content: "";
  }
  .cell:focus-visible {
    z-index: 1;
    outline: 3px solid #fde68a;
    outline-offset: -3px;
  }
  @media (hover: hover) {
    .target:hover,
    .capture:hover {
      box-shadow: inset 0 0 0 100px rgb(101 163 13 / 0.35);
    }
  }

  .pieces {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .piece {
    position: absolute;
    top: 0;
    left: 0;
    width: 12.5%;
    height: 12.5%;
    transition: transform var(--slide) cubic-bezier(0.3, 0.1, 0.25, 1);
  }
  .piece.put {
    transition: none;
  }
  .piece.held {
    z-index: 2;
    transition: none;
  }
  .drawing {
    width: 100%;
    height: 100%;
    transition: scale 0.12s;
  }
  .held .drawing {
    scale: 1.18;
    filter: drop-shadow(0 0.5cqw 0.6cqw rgb(0 0 0 / 0.5));
  }
</style>
