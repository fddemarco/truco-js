/**
 * Where every card goes on the felt, from the room there is: the mazo, the pozo and the four
 * pilas on top, the seven columns under them. Pure numbers (px from the felt's corner), so the
 * table only moves each card to its place.
 */
import { SUITS } from "$lib/cards";
import { cardOf, COLUMNS, type Card, type Source, type State } from "./game";

export interface Box {
  x: number;
  y: number;
}

export interface Placed extends Box {
  z: number;
  faceUp: boolean;
  /** How much of its top is in sight under the card over it; null when nothing covers it. */
  strip: number | null;
  /** Where it is taken from, for a card that can be played. */
  source: Source | null;
}

export interface Layout {
  card: { width: number; height: number };
  felt: { width: number; height: number };
  stock: Box;
  waste: Box;
  piles: Box[];
  columns: Box[];
  cards: Map<Card, Placed>;
}

const RATIO = 1.5; // the cards' height over their width
/** Rows of card heights the felt makes room for: the top row and columns of a usual length. */
const ROWS = 4.2;
/** On its side a phone has no height to spare: the columns draw closer together sooner. */
const SHORT = { height: 400, rows: 3.3, pad: 8 };
const TOP_GAP = 0.16;
const DOWN_STEP = 0.11;
const UP_STEP = 0.36;

export function layoutOf(state: State, room: { width: number; height: number }): Layout {
  const phone = room.width < 640;
  const short = room.height < SHORT.height;
  const pad = phone ? 6 : short ? SHORT.pad : 20;
  const rows = short ? SHORT.rows : ROWS;
  const gapRatio = phone ? 0.08 : 0.16;
  const across = COLUMNS + (COLUMNS - 1) * gapRatio;
  const width = Math.max(
    24,
    Math.min((room.width - 2 * pad) / across, (room.height - 2 * pad) / (rows * RATIO), 170),
  );
  const height = width * RATIO;
  const step = width * (1 + gapRatio);
  const x = (column: number) => pad + column * step;
  const top = pad;
  const under = pad + height * (1 + TOP_GAP);

  const cards = new Map<Card, Placed>();
  const stock = { x: x(0), y: top };
  const waste = { x: x(1), y: top };
  const piles = SUITS.map((_, i) => ({ x: x(3 + i), y: top }));
  const columns = state.columns.map((_, i) => ({ x: x(i), y: under }));

  state.stock.forEach((card, z) =>
    cards.set(card, { ...stock, z, faceUp: false, strip: null, source: null }),
  );

  // Turning three shows the last three, side by side; only the last one can be played (S5.2).
  const fan = state.options.draw === 3 ? 3 : 1;
  state.waste.forEach((card, z) => {
    const last = z === state.waste.length - 1;
    const place = Math.max(0, z - Math.max(0, state.waste.length - fan));
    cards.set(card, {
      x: waste.x + place * width * 0.5,
      y: top,
      z,
      faceUp: true,
      strip: null,
      source: last ? { from: "waste" } : null,
    });
  });

  state.piles.forEach((count, suit) => {
    for (let value = 0; value < count; value++)
      cards.set(cardOf(value, suit), {
        ...piles[suit],
        z: value,
        faceUp: true,
        strip: null,
        source: value === count - 1 ? { from: "pile", suit } : null,
      });
  });

  // A long column draws its cards closer together instead of going past the felt.
  const length = room.height - pad - under - height;
  state.columns.forEach((column, i) => {
    const n = column.cards.length;
    const ups = Math.max(0, n - 1 - column.down);
    const downStep = Math.min(height * DOWN_STEP, column.down ? (length * 0.35) / column.down : 0);
    const upStep = ups ? Math.min(height * UP_STEP, (length - downStep * column.down) / ups) : 0;
    column.cards.forEach((card, z) => {
      const faceUp = z >= column.down;
      cards.set(card, {
        x: columns[i].x,
        y: under + Math.min(z, column.down) * downStep + Math.max(0, z - column.down) * upStep,
        z,
        faceUp,
        strip: faceUp && z < n - 1 ? upStep : null,
        source: faceUp ? { from: "column", column: i, index: z } : null,
      });
    });
  });

  return {
    card: { width, height },
    felt: { width: phone ? room.width : x(COLUMNS - 1) + width + pad, height: room.height },
    stock,
    waste,
    piles,
    columns,
    cards,
  };
}

/** The most two boxes of a card's size overlap, as a share of a card. */
export function overlap(a: Box, b: Box, size: { width: number; height: number }): number {
  const w = Math.max(0, size.width - Math.abs(a.x - b.x));
  const h = Math.max(0, size.height - Math.abs(a.y - b.y));
  return (w * h) / (size.width * size.height);
}
