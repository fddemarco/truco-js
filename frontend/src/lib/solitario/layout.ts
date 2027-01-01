/**
 * Where every card goes on the felt, from the room there is: the mazo, the pozo and the four
 * pilas on top, the seven columns under them. On a phone held upright the seven columns lie on
 * their side, one under another and growing to the right, with the rest down the right edge. Pure
 * numbers (px from the felt's corner), so the table only moves each card to its place.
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
  /** The columns lie on their side: they grow to the right. */
  sideways: boolean;
  cards: Map<Card, Placed>;
}

const RATIO = 1.5; // the cards' height over their width
/** Rows of card heights the felt makes room for: the top row and columns of a usual length. */
const ROWS = 4.2;
/** On its side a phone has no height to spare: the columns draw closer together sooner. */
const SHORT = { height: 400, rows: 3.3, pad: 8 };
const PHONE_PAD = 6;
const TOP_GAP = 0.16;
const DOWN_STEP = 0.11;
const UP_STEP = 0.36;

/** On their side: the room between rows over a card's height, and the steps over its width. */
const ROW_GAP = 0.04;
const DOWN_STEP_SIDE = 0.18;
const UP_STEP_SIDE = 0.6;
/** Between the longest row and the pilas, in px. */
const SIDE_GAP = 14;

/** Where the places are, before any card is put on them. */
interface Places {
  width: number;
  feltWidth: number;
  stock: Box;
  waste: Box;
  /** From one card of a pozo of three to the next. */
  fan: Box;
  piles: Box[];
  columns: Box[];
  /** From a column's card to the next, face down and face up, when there is room. */
  steps: { down: number; up: number };
  /** How far from its first card a column's last one can go. */
  length: number;
  sideways: boolean;
}

type Room = { width: number; height: number };

/** The mazo, the pozo and the pilas in a row, and the seven columns in another. */
function upright(room: Room): Places {
  const phone = room.width < 640;
  const short = room.height < SHORT.height;
  const pad = phone ? PHONE_PAD : short ? SHORT.pad : 20;
  const rows = short ? SHORT.rows : ROWS;
  const gapRatio = phone ? 0.08 : 0.16;
  const across = COLUMNS + (COLUMNS - 1) * gapRatio;
  const width = Math.max(
    24,
    Math.min((room.width - 2 * pad) / across, (room.height - 2 * pad) / (rows * RATIO), 170),
  );
  const height = width * RATIO;
  const x = (column: number) => pad + column * width * (1 + gapRatio);
  const under = pad + height * (1 + TOP_GAP);
  return {
    width,
    feltWidth: phone ? room.width : x(COLUMNS - 1) + width + pad,
    stock: { x: x(0), y: pad },
    waste: { x: x(1), y: pad },
    fan: { x: width * 0.5, y: 0 },
    piles: SUITS.map((_, i) => ({ x: x(3 + i), y: pad })),
    columns: Array.from({ length: COLUMNS }, (_, i) => ({ x: x(i), y: under })),
    steps: { down: height * DOWN_STEP, up: height * UP_STEP },
    length: room.height - pad - under - height,
    sideways: false,
  };
}

/** Seven rows, and at their right the mazo, the pozo (two rows, for three cards) and the pilas. */
function onTheirSide(room: Room): Places {
  const pad = PHONE_PAD;
  const height = (room.height - 2 * pad) / (COLUMNS + (COLUMNS - 1) * ROW_GAP);
  const width = height / RATIO;
  const y = (row: number) => pad + row * height * (1 + ROW_GAP);
  const side = room.width - pad - width;
  return {
    width,
    feltWidth: room.width,
    stock: { x: side, y: y(0) },
    waste: { x: side, y: y(1) },
    fan: { x: 0, y: height * 0.5 },
    piles: SUITS.map((_, i) => ({ x: side, y: y(3 + i) })),
    columns: Array.from({ length: COLUMNS }, (_, i) => ({ x: pad, y: y(i) })),
    steps: { down: width * DOWN_STEP_SIDE, up: width * UP_STEP_SIDE },
    length: side - SIDE_GAP - width - pad,
    sideways: true,
  };
}

export function layoutOf(state: State, room: Room): Layout {
  const phoneUpright = room.width < 640 && room.height > room.width;
  const places = phoneUpright ? onTheirSide(room) : upright(room);
  const { width, feltWidth, stock, waste, fan, piles, columns, steps, length, sideways } = places;
  const height = width * RATIO;
  const cards = new Map<Card, Placed>();

  state.stock.forEach((card, z) => cards.set(card, { ...stock, z, faceUp: false, source: null }));

  // Turning three shows the last three; only the last one can be played (S5.2).
  const shown = state.options.draw === 3 ? 3 : 1;
  state.waste.forEach((card, z) => {
    const last = z === state.waste.length - 1;
    const place = Math.max(0, z - Math.max(0, state.waste.length - shown));
    cards.set(card, {
      x: waste.x + place * fan.x,
      y: waste.y + place * fan.y,
      z,
      faceUp: true,
      source: last ? { from: "waste" } : null,
    });
  });

  state.piles.forEach((count, suit) => {
    for (let value = 0; value < count; value++)
      cards.set(cardOf(value, suit), {
        ...piles[suit],
        z: value,
        faceUp: true,
        source: value === count - 1 ? { from: "pile", suit } : null,
      });
  });

  // A long column draws its cards closer together instead of going past its room: first the
  // face-down ones, to half their step, since there is nothing to read on them.
  state.columns.forEach((column, i) => {
    const { down } = column;
    const ups = Math.max(0, column.cards.length - 1 - down);
    const spare = down ? (length - ups * steps.up) / down : 0;
    const most = down ? (length * 0.35) / down : 0;
    const downStep = Math.min(steps.down, most, Math.max(steps.down / 2, spare));
    const upStep = ups ? Math.min(steps.up, (length - downStep * down) / ups) : 0;
    column.cards.forEach((card, z) => {
      const faceUp = z >= down;
      const along = Math.min(z, down) * downStep + Math.max(0, z - down) * upStep;
      cards.set(card, {
        x: columns[i].x + (sideways ? along : 0),
        y: columns[i].y + (sideways ? 0 : along),
        z,
        faceUp,
        source: faceUp ? { from: "column", column: i, index: z } : null,
      });
    });
  });

  return {
    card: { width, height },
    felt: { width: feltWidth, height: room.height },
    stock,
    waste,
    piles,
    columns,
    sideways,
    cards,
  };
}

/** The most two boxes of a card's size overlap, as a share of a card. */
export function overlap(a: Box, b: Box, size: { width: number; height: number }): number {
  const w = Math.max(0, size.width - Math.abs(a.x - b.x));
  const h = Math.max(0, size.height - Math.abs(a.y - b.y));
  return (w * h) / (size.width * size.height);
}
