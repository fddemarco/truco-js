/**
 * Burako's rules in a few lines, for the table to say what a selection of tiles does before it
 * is sent and for the lessons to work their answers out (docs/rulebook-burako.md; the engine,
 * `backend/app/burako/`, is the referee).
 */
import { COLORS, type MeldView, type Tile } from "./types";

export const CANASTA = 7;
export const PURE = 200;
export const IMPURE = 100;
export const CLOSE = 100;
export const NO_POT = 100;
const TOP = 13;
const HIGH_ACE = 14; // where a 1 goes after the 13

export const isJoker = (c: Tile) => c.number === 0;
/** It can stand for another tile: a joker or a two (U1.2). */
export const isWild = (c: Tile) => c.number === 0 || c.number === 2;

/** What a tile is worth (U1.3). */
export function value(c: Tile): number {
  if (c.number <= 2) return [50, 15, 20][c.number];
  return c.number >= 8 ? 10 : 5;
}
export const total = (tiles: readonly Tile[]) => tiles.reduce((n, c) => n + value(c), 0);

/** What some tiles make: in the order they lie, and the place of the one that is a joker. */
export type Combo = Pick<MeldView, "kind" | "number"> & { tiles: Tile[]; wild: number | null };

/** How a hand is sorted: by colour or by number, the jokers last. */
export function sortTiles(tiles: readonly Tile[], by: "color" | "number"): Tile[] {
  const color = (c: Tile) => (isJoker(c) ? COLORS.length : COLORS.indexOf(c.suit as never));
  const number = (c: Tile) => (isJoker(c) ? TOP + 1 : c.number);
  return [...tiles].sort((x, y) =>
    by === "color"
      ? color(x) - color(y) || number(x) - number(y)
      : number(x) - number(y) || color(x) - color(y),
  );
}

/** What the tiles make, whatever order they come in, or null (U5). */
export function arrange(tiles: readonly Tile[]): Combo | null {
  if (tiles.length < 3) return null;
  const sorted = sortTiles(tiles, "color");
  return asGroup(sorted) ?? asRun(sorted);
}

function asGroup(tiles: Tile[]): Combo | null {
  for (const number of new Set(tiles.map((c) => c.number))) {
    const naturals = tiles.filter((c) => c.number === number);
    const rest = tiles.filter((c) => c.number !== number);
    if (number && rest.length <= 1 && rest.every(isWild) && naturals.length > 1) {
      const wild = rest.length ? naturals.length : null;
      return { kind: "group", number, tiles: [...naturals, ...rest], wild };
    }
  }
  return null;
}

function asRun(tiles: Tile[]): Combo | null {
  const plain = tiles.filter((c) => !isWild(c));
  const color = plain[0]?.suit;
  if (!color || plain.some((c) => c.suit !== color)) return null;
  const aces = plain.filter((c) => c.number === 1);
  const base = new Map(plain.filter((c) => c.number !== 1).map((c) => [c.number, c]));
  if (base.size + aces.length < plain.length || aces.length > 2) return null;
  const wilds = tiles.filter(isWild);
  const two = wilds.find((c) => c.number === 2 && c.suit === color);
  const ends = [[[]], [[1], [HIGH_ACE]], [[1, HIGH_ACE]]][aces.length];
  // A two that fits in its place is a two (U5.4), so that is tried first.
  for (const own of two ? [two, null] : [null]) {
    const loose = wilds.filter((c) => c !== own);
    if (loose.length > 1) continue;
    for (const places of ends) {
      const at = new Map(base);
      for (const place of places) at.set(place, aces[0]);
      if (own) at.set(2, own);
      const found = run(at, loose[0] ?? null);
      if (found) return found;
    }
  }
  return null;
}

/** The run of the tiles at their numbers, the joker in the gap or at an end (U5.5). */
function run(at: Map<number, Tile>, wild: Tile | null): Combo | null {
  let low = Math.min(...at.keys());
  let high = Math.max(...at.keys());
  const missing = high - low + 1 - at.size;
  if (missing > (wild ? 1 : 0)) return null;
  let place: number | null = null;
  if (wild) {
    if (missing) {
      place = low;
      while (at.has(place)) place++;
    } else if (high < HIGH_ACE) place = ++high;
    else if (low > 1) place = --low;
    else return null;
    at.set(place, wild);
  }
  const tiles = Array.from({ length: high - low + 1 }, (_, i) => at.get(low + i)!);
  return { kind: "run", number: low, tiles, wild: place === null ? null : place - low };
}

/** A meld with more tiles, if it still is one of its kind. */
export function extended(combo: readonly Tile[], more: readonly Tile[]): Combo | null {
  const before = arrange(combo);
  const after = arrange([...combo, ...more]);
  return before && after && before.kind === after.kind ? after : null;
}

/** What a meld's canasta is worth: 0 with fewer than seven tiles (U6, U10.2). */
export function bonus(combo: Combo): number {
  if (combo.tiles.length < CANASTA) return 0;
  return combo.wild === null ? PURE : IMPURE;
}

/** The number a tile of a meld stands for: 14 is a 1 after the 13. */
export const placeNumber = (combo: Pick<Combo, "kind" | "number">, i: number) => {
  const number = combo.kind === "group" ? combo.number : combo.number + i;
  return number === HIGH_ACE ? 1 : number;
};

/** Why tiles that were picked together aren't a meld, for someone new. */
export type Why = "short" | "wilds" | "mixed";

export function whyNot(tiles: readonly Tile[]): Why | null {
  if (arrange(tiles)) return null;
  if (tiles.length < 3) return "short";
  // Without one of its jokers it would be one: there are too many.
  const spare = tiles.findIndex(
    (c, i) => isWild(c) && tiles.length > 3 && arrange(tiles.filter((_, j) => j !== i)) !== null,
  );
  return spare >= 0 || tiles.filter(isJoker).length > 1 ? "wilds" : "mixed";
}

/** What the picked tiles do: a new meld, or more for the side's ones they fit. */
export interface Reading {
  fresh: Combo | null;
  /** The places of the side's melds that take them. */
  onto: number[];
  why: Why | null;
}

export function read(picked: readonly Tile[], melds: readonly (readonly Tile[])[]): Reading {
  if (!picked.length) return { fresh: null, onto: [], why: null };
  const onto = melds.flatMap((m, i) => (extended(m, picked) ? [i] : []));
  return { fresh: arrange(picked), onto, why: onto.length ? null : whyNot(picked) };
}

const CODES: Record<string, string> = { n: "black", a: "blue", r: "red", m: "yellow" };

/** Tiles from codes: `7n` the black 7, a blue, r red, m yellow; `*` a joker. */
export function tiles(codes: string): Tile[] {
  return codes.split(/\s+/).map((code) => {
    if (code === "*") return { number: 0, suit: "joker" };
    const suit = CODES[code.slice(-1)];
    const number = Number(code.slice(0, -1));
    if (!suit || !(number >= 1 && number <= TOP)) throw new Error(`bad tile code ${code}`);
    return { number, suit };
  });
}
