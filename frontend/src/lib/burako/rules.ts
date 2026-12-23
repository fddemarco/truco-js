/**
 * Burako's rules in a few lines, for the table to say what a selection of tiles does before it
 * is sent and for the lessons to work their answers out (docs/reglamento-burako.md; the engine,
 * `backend/app/burako/`, is the referee).
 */
import { COLORS, type MeldView, type Tile } from "./types";

export const CANASTA = 7;
export const PURE = 200;
export const IMPURE = 100;
export const CLOSE = 100;
export const NO_MUERTO = 100;
const TOP = 13;
const HIGH_ACE = 14; // where a 1 goes after the 13

export const isComodin = (c: Tile) => c.number === 0;
/** It can stand for another tile: a comodín or a two (U1.2). */
export const isWild = (c: Tile) => c.number === 0 || c.number === 2;

/** What a tile is worth (U1.3). */
export function value(c: Tile): number {
  if (c.number <= 2) return [50, 15, 20][c.number];
  return c.number >= 8 ? 10 : 5;
}
export const total = (tiles: readonly Tile[]) => tiles.reduce((n, c) => n + value(c), 0);

/** What some tiles make: in the order they lie, and the place of the one that is a comodín. */
export type Juego = Pick<MeldView, "kind" | "number"> & { tiles: Tile[]; wild: number | null };

/** How a hand is sorted: by colour or by number, the comodines last. */
export function sortTiles(tiles: readonly Tile[], by: "color" | "number"): Tile[] {
  const color = (c: Tile) => (isComodin(c) ? COLORS.length : COLORS.indexOf(c.suit as never));
  const number = (c: Tile) => (isComodin(c) ? TOP + 1 : c.number);
  return [...tiles].sort((x, y) =>
    by === "color"
      ? color(x) - color(y) || number(x) - number(y)
      : number(x) - number(y) || color(x) - color(y),
  );
}

/** What the tiles make, whatever order they come in, or null (U5). */
export function arrange(tiles: readonly Tile[]): Juego | null {
  if (tiles.length < 3) return null;
  const sorted = sortTiles(tiles, "color");
  return pierna(sorted) ?? escalera(sorted);
}

function pierna(tiles: Tile[]): Juego | null {
  for (const number of new Set(tiles.map((c) => c.number))) {
    const naturals = tiles.filter((c) => c.number === number);
    const rest = tiles.filter((c) => c.number !== number);
    if (number && rest.length <= 1 && rest.every(isWild) && naturals.length > 1) {
      const wild = rest.length ? naturals.length : null;
      return { kind: "pierna", number, tiles: [...naturals, ...rest], wild };
    }
  }
  return null;
}

function escalera(tiles: Tile[]): Juego | null {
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

/** The escalera of the tiles at their numbers, the comodín in the gap or at an end (U5.5). */
function run(at: Map<number, Tile>, wild: Tile | null): Juego | null {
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
  return { kind: "escalera", number: low, tiles, wild: place === null ? null : place - low };
}

/** A juego with more tiles, if it still is one of its kind. */
export function extended(juego: readonly Tile[], more: readonly Tile[]): Juego | null {
  const before = arrange(juego);
  const after = arrange([...juego, ...more]);
  return before && after && before.kind === after.kind ? after : null;
}

/** What a juego's canasta is worth: 0 with fewer than seven tiles (U6, U10.2). */
export function bonus(juego: Juego): number {
  if (juego.tiles.length < CANASTA) return 0;
  return juego.wild === null ? PURE : IMPURE;
}

/** The number a tile of a juego stands for: 14 is a 1 after the 13. */
export const placeNumber = (juego: Pick<Juego, "kind" | "number">, i: number) => {
  const number = juego.kind === "pierna" ? juego.number : juego.number + i;
  return number === HIGH_ACE ? 1 : number;
};

/** Why tiles that were picked together aren't a juego, for someone new. */
export type Why = "short" | "wilds" | "mixed";

export function whyNot(tiles: readonly Tile[]): Why | null {
  if (arrange(tiles)) return null;
  if (tiles.length < 3) return "short";
  // Without one of its comodines it would be one: there are too many.
  const spare = tiles.findIndex(
    (c, i) => isWild(c) && tiles.length > 3 && arrange(tiles.filter((_, j) => j !== i)) !== null,
  );
  return spare >= 0 || tiles.filter(isComodin).length > 1 ? "wilds" : "mixed";
}

/** What the picked tiles do: a new juego, or more for the side's ones they fit. */
export interface Reading {
  fresh: Juego | null;
  /** The places of the side's juegos that take them. */
  onto: number[];
  why: Why | null;
}

export function read(picked: readonly Tile[], melds: readonly (readonly Tile[])[]): Reading {
  if (!picked.length) return { fresh: null, onto: [], why: null };
  const onto = melds.flatMap((m, i) => (extended(m, picked) ? [i] : []));
  return { fresh: arrange(picked), onto, why: onto.length ? null : whyNot(picked) };
}

const CODES: Record<string, string> = { n: "negro", a: "azul", r: "rojo", m: "amarillo" };

/** Tiles from codes: `7n` the black 7, a azul, r rojo, m amarillo; `*` a comodín. */
export function tiles(codes: string): Tile[] {
  return codes.split(/\s+/).map((code) => {
    if (code === "*") return { number: 0, suit: "comodin" };
    const suit = CODES[code.slice(-1)];
    const number = Number(code.slice(0, -1));
    if (!suit || !(number >= 1 && number <= TOP)) throw new Error(`bad tile code ${code}`);
    return { number, suit };
  });
}
