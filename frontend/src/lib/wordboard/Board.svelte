<script lang="ts">
  import { t } from "$lib/i18n.svelte";
  import { at, EMPTY, LETTER, SQUARES, WORD, type Placed } from "./board";
  import Tile from "./Tile.svelte";
  import type { Cursor } from "./tray.svelte";
  import type { Language } from "./types";

  // The board: navy enamel, the squares that multiply told apart by their shape (a circle for
  // the letter, a diamond for the word) and how full it is (outlined twice, filled three
  // times), and the tiles. The table and the lessons draw it; `window` crops it for a lesson.
  let {
    rows,
    language,
    placed = [],
    ghost = [],
    marked = [],
    cursor = null,
    target = null,
    badge = null,
    shaking = false,
    landing = false,
    window: crop = [0, 0, SQUARES.length, SQUARES.length],
    onSquare,
    onGrab,
  }: {
    rows: readonly string[];
    language: Language;
    /** The tiles of the play being made. */
    placed?: readonly Placed[];
    /** A hint's tiles, see-through. */
    ghost?: readonly Placed[];
    /** The last play's tiles. */
    marked?: readonly { row: number; col: number }[];
    cursor?: Cursor | null;
    /** The square a dragged tile would land on. */
    target?: { row: number; col: number } | null;
    /** What the play being made is worth, by its last tile. */
    badge?: number | null;
    shaking?: boolean;
    /** The marked tiles have just been put down. */
    landing?: boolean;
    /** Row, column, rows and columns to draw. */
    window?: [number, number, number, number];
    onSquare?: (row: number, col: number) => void;
    /** A finger or the mouse on a tile of the play being made. */
    onGrab?: (e: PointerEvent, row: number, col: number) => void;
  } = $props();

  const squares = $derived(
    Array.from({ length: crop[2] * crop[3] }, (_, i) => ({
      row: crop[0] + Math.floor(i / crop[3]),
      col: crop[1] + (i % crop[3]),
    })),
  );
  const find = (list: readonly Placed[], row: number, col: number) =>
    list.find((p) => p.row === row && p.col === col);
  const has = (list: readonly { row: number; col: number }[], row: number, col: number) =>
    list.findIndex((p) => p.row === row && p.col === col);
  const mid = (SQUARES.length - 1) / 2;
  const last = $derived(
    placed.length ? placed.reduce((a, b) => (b.row + b.col > a.row + a.col ? b : a)) : null,
  );

  function name(row: number, col: number): string {
    const mine = find(placed, row, col);
    const tile = mine?.letter ?? at(rows, row, col);
    const kind = SQUARES[row][col];
    const what =
      tile !== EMPTY
        ? tile.toUpperCase()
        : LETTER[kind]
          ? t("wordboard.square.letter", { n: LETTER[kind] })
          : row === mid && col === mid
            ? t("wordboard.square.sun")
            : WORD[kind]
              ? t("wordboard.square.word", { n: WORD[kind] })
              : t("wordboard.square.plain");
    return t("wordboard.square", { row: row + 1, col: col + 1, what });
  }
</script>

{#snippet square(row: number, col: number)}
  {@const kind = SQUARES[row][col]}
  {@const tile = at(rows, row, col)}
  {@const mine = find(placed, row, col)}
  {@const hinted = find(ghost, row, col)}
  {@const mark = has(marked, row, col)}
  {#if tile !== EMPTY}
    <span
      class="piece"
      class:marked={mark >= 0}
      class:landing={mark >= 0 && landing}
      style="--i: {Math.max(mark, 0)}"
    >
      <Tile letter={tile.toUpperCase()} {language} joker={tile !== tile.toUpperCase()} />
    </span>
  {:else if mine}
    <span class="piece mine" class:shaking>
      <Tile letter={mine.letter} {language} joker={mine.joker} />
      {#if badge !== null && mine === last}<span class="badge" data-testid="badge">{badge}</span
        >{/if}
    </span>
  {:else if hinted}
    <span class="piece hinted"><Tile letter={hinted.letter} {language} joker={hinted.joker} /></span
    >
  {:else if row === mid && col === mid}
    <svg viewBox="0 0 100 100" class="sun" aria-hidden="true">
      {#each Array.from({ length: 12 }, (_, i) => i * 30) as turn (turn)}
        <path
          d={turn % 60 ? "M46 26 50 8 54 26Z" : "M45 27 Q56 17 50 3 Q43 15 45 27Z"}
          transform="rotate({turn} 50 50)"
        />
      {/each}
      <circle cx="50" cy="50" r="21" />
    </svg>
  {:else if LETTER[kind]}
    <span class="circle" class:full={LETTER[kind] === 3}><b>×{LETTER[kind]}</b></span>
  {:else if WORD[kind]}
    <span class="diamond" class:full={WORD[kind] === 3}><b>×{WORD[kind]}</b></span>
  {/if}
{/snippet}

<div class="board" style="--cols: {crop[3]}" data-testid="board">
  {#each squares as { row, col } (`${row}-${col}`)}
    {@const here = cursor?.row === row && cursor.col === col}
    {#if onSquare}
      <button
        type="button"
        class="square"
        class:target={target?.row === row && target.col === col}
        class:here
        tabindex="-1"
        data-square="{row}-{col}"
        aria-label={name(row, col)}
        onclick={() => onSquare(row, col)}
        onpointerdown={(e) => find(placed, row, col) && onGrab?.(e, row, col)}
      >
        {@render square(row, col)}
        {#if here}<span class="arrow" class:down={cursor?.down} aria-hidden="true">▶</span>{/if}
      </button>
    {:else}
      <span class="square">{@render square(row, col)}</span>
    {/if}
  {/each}
</div>

<style>
  .board {
    display: grid;
    grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
    gap: 1px;
    width: 100%;
    padding: 1.4%;
    border-radius: 2.2%;
    background: #0c1d36;
    /* A sign's frame: enamel, a gold fillet, the edge. */
    box-shadow:
      inset 0 0 0 2px #0a182d,
      inset 0 0 0 4px #c9a24d,
      0 0 0 1px rgb(0 0 0 / 0.5),
      0 12px 30px rgb(0 0 0 / 0.45);
    user-select: none;
  }
  .square {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    aspect-ratio: 1;
    min-width: 0;
    padding: 0;
    border-radius: 8%;
    background: #1d3b66;
    container-type: inline-size;
  }
  button.square:has(.mine) {
    cursor: grab;
    touch-action: none;
  }
  .square.target {
    background: #3f6fae;
    box-shadow: 0 0 0 2px #fcd34d;
    z-index: 2;
  }
  .square.here {
    background: #2f568c;
    box-shadow: inset 0 0 0 2px #fcd34d;
  }
  .square:focus-visible {
    outline: 2px solid #fcd34d;
  }
  .circle,
  .diamond {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 38cqw;
    line-height: 1;
    letter-spacing: -0.04em;
  }
  .circle {
    inset: 11%;
    border: max(1px, 5cqw) solid #7cc4d8;
    border-radius: 50%;
    color: #a9dfec;
  }
  .circle.full {
    background: #7cc4d8;
    color: #0c2a3f;
  }
  .diamond {
    inset: 17%;
    border: max(1px, 5cqw) solid #e8a94a;
    border-radius: 10%;
    color: #f7cd86;
    rotate: 45deg;
  }
  .diamond b {
    rotate: -45deg;
  }
  .diamond.full {
    background: #e8a94a;
    color: #3d2205;
  }
  .here .circle,
  .here .diamond {
    opacity: 0.35;
  }
  .sun {
    width: 96%;
    fill: #f2b93b;
  }
  .piece {
    position: relative;
    display: block;
    width: 97%;
  }
  .piece.marked {
    border-radius: 16%;
    box-shadow: 0 0 0 max(2px, 6cqw) #8ed0ff;
    z-index: 1;
  }
  .piece.mine {
    border-radius: 16%;
    box-shadow: 0 0 0 max(2px, 6cqw) #fcd34d;
    z-index: 1;
  }
  .piece.hinted {
    opacity: 0.62;
    filter: hue-rotate(70deg) saturate(1.6);
  }
  .landing {
    animation: land calc(0.35s / var(--pace, 1)) ease-out backwards;
    animation-delay: calc(var(--i) * 0.07s / var(--pace, 1));
  }
  .shaking {
    animation: shake 0.4s;
  }
  .badge {
    position: absolute;
    right: -30%;
    bottom: -30%;
    min-width: 60%;
    padding: 0.15em 0.35em;
    border-radius: 99px;
    background: #fcd34d;
    color: #451a03;
    font-size: max(11px, 40cqw);
    font-weight: 900;
    line-height: 1.1;
    text-align: center;
    z-index: 3;
    pointer-events: none;
  }
  .arrow {
    position: absolute;
    color: #fcd34d;
    font-size: 46cqw;
    line-height: 1;
  }
  .arrow.down {
    rotate: 90deg;
  }
  @keyframes land {
    from {
      opacity: 0;
      transform: translateY(-60%) scale(1.5);
    }
  }
  @keyframes shake {
    20%,
    60% {
      transform: translateX(-8%);
    }
    40%,
    80% {
      transform: translateX(8%);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .landing,
    .shaking {
      animation: none;
    }
  }
</style>
