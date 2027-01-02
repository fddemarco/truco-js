/**
 * The board, the tiles and what a play is worth (docs/rulebook-wordboard.md, cited as (P4.1)),
 * so the table counts a word while it is being put down and the lessons work their answers
 * out. The engine (`backend/app/wordboard/`) is the referee, and the only one with the
 * dictionary; `tiles.json` is its board and tiles (`tests/wordboard/test_shared.py`).
 */
import shared from "./tiles.json";
import type { Language } from "./types";

export const SQUARES: readonly string[] = shared.squares;
export const SIZE = SQUARES.length;
export const CENTRE = (SIZE - 1) / 2; // the sun (P3.2)
export const RACK = shared.rack;
export const FULL_RACK = shared.fullRack; // for playing all seven tiles (P6.4)
export const JOKER = "?";
export const EMPTY = ".";

/** What a square multiplies: the letter on it or the whole word (P3.1). */
export const LETTER: Record<string, number> = { "2": 2, "3": 3 };
export const WORD: Record<string, number> = { D: 2, T: 3 };

type Tiles = Record<string, number[]>; // each letter's count and value
const tilesOf = (language: Language) => shared.tiles[language] as Tiles;

/** What a joker can be in a language, in its alphabet's order (P1.5). */
export const alphabet = (language: Language): string[] => Object.keys(tilesOf(language));

/** A tile's value; a joker's is 0. */
export const valueOf = (language: Language, letter: string): number =>
  tilesOf(language)[letter]?.[1] ?? 0;

/** A letter on a square, put down this turn. */
export interface Placed {
  row: number;
  col: number;
  letter: string;
  joker: boolean;
}

/** Why a placement isn't a play (P4.1 to P4.4). */
export type Reason = "line" | "gap" | "centre" | "touch" | "short";
export type Count =
  | { ok: true; words: { word: string; points: number }[]; points: number; full: boolean }
  | { ok: false; reason: Reason };

export const at = (rows: readonly string[], row: number, col: number): string =>
  rows[row]?.[col] ?? EMPTY;

export const inside = (row: number, col: number) =>
  row >= 0 && col >= 0 && row < SIZE && col < SIZE;

/** Whether a free square touches a tile of the board. */
const touches = (rows: readonly string[], { row, col }: Placed) =>
  [at(rows, row - 1, col), at(rows, row + 1, col), at(rows, row, col - 1), at(rows, row, col + 1)] //
    .some((x) => x !== EMPTY);

/** Where the tiles can't lie (P4.1 to P4.3), or whether they go down. */
function lie(rows: readonly string[], placed: readonly Placed[]): Reason | { down: boolean } {
  const down = placed.length > 1 && placed.every((p) => p.col === placed[0].col);
  if (!down && placed.some((p) => p.row !== placed[0].row)) return "line";
  const along = placed.map((p) => (down ? p.row : p.col));
  const { row, col } = placed[0];
  for (let i = Math.min(...along); i <= Math.max(...along); i++)
    if (!along.includes(i) && at(rows, down ? i : row, down ? col : i) === EMPTY) return "gap";
  if (rows.every((line) => /^\.*$/.test(line))) {
    if (!placed.some((p) => p.row === CENTRE && p.col === CENTRE)) return "centre";
  } else if (!placed.some((p) => touches(rows, p))) return "touch";
  return { down };
}

/** Count a placement as the engine does (P6), or say why it isn't a play. */
export function count(
  rows: readonly string[],
  placed: readonly Placed[],
  language: Language,
): Count | null {
  if (!placed.length) return null;
  const how = lie(rows, placed);
  if (typeof how === "string") return { ok: false, reason: how };
  const fresh = new Map(placed.map((p) => [p.row * SIZE + p.col, p]));

  function through(start: Placed, down: boolean) {
    const [dr, dc] = down ? [1, 0] : [0, 1];
    const tile = (row: number, col: number) => {
      const mine = inside(row, col) ? fresh.get(row * SIZE + col) : undefined;
      if (mine) return mine.joker ? mine.letter.toLowerCase() : mine.letter;
      return at(rows, row, col);
    };
    let { row, col } = start;
    while (tile(row - dr, col - dc) !== EMPTY) [row, col] = [row - dr, col - dc];
    let [word, points, times] = ["", 0, 1];
    for (let x = tile(row, col); x !== EMPTY; x = tile(row, col)) {
      const letter = x.toUpperCase();
      const square = fresh.has(row * SIZE + col) ? SQUARES[row][col] : EMPTY;
      points += (x === letter ? valueOf(language, letter) : 0) * (LETTER[square] ?? 1);
      times *= WORD[square] ?? 1;
      word += letter;
      [row, col] = [row + dr, col + dc];
    }
    return word.length > 1 ? [{ word, points: points * times }] : [];
  }

  const words = [
    ...through(placed[0], how.down),
    ...placed.flatMap((p) => through(p, !how.down)), //
  ];
  if (!words.length) return { ok: false, reason: "short" };
  const full = placed.length === RACK;
  const points = words.reduce((sum, w) => sum + w.points, 0) + (full ? FULL_RACK : 0);
  return { ok: true, words, points, full };
}
