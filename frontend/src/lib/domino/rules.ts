/**
 * Dominó's rules in a few lines, for the lessons to work their answers out
 * (docs/reglamento-domino.md; the engine, `backend/app/domino/`, is the referee).
 */
import { pips, type Tile } from "./types";

/** Tiles from codes: `63` is the 6-3 with the 6 on the left. */
export const tiles = (codes: string): Tile[] =>
  codes.split(/\s+/).map((code) => {
    if (!/^[0-6]{2}$/.test(code)) throw new Error(`bad tile code ${code}`);
    return { a: Number(code[0]), b: Number(code[1]) };
  });

/** The numbers at both ends of a line. */
export const endsOf = (line: Tile[]): [number, number] => [line[0].a, line[line.length - 1].b];

const has = (t: Tile, n: number) => t.a === n || t.b === n;

/** Whether a tile goes at some end (D5.1). */
export const fits = (t: Tile, line: Tile[]) => endsOf(line).some((n) => has(t, n));

/** The tile that opens a mano: the highest double, else the highest tile (D4.1). */
export function salidaOf(all: Tile[]): Tile {
  const rank = (t: Tile) => (t.a === t.b ? 100 : 0) + Math.max(t.a, t.b) * 10 + Math.min(t.a, t.b);
  return all.reduce((best, t) => (rank(t) > rank(best) ? t : best));
}

/** The tiles with a number, out of the seven there are, that aren't among `seen`. */
export const unseen = (number: number, seen: Tile[]) =>
  7 - seen.filter((t) => has(t, number)).length;

/** What going out scores each for themselves: what the others hold (D7.1). */
export const dominoPoints = (others: Tile[][]) => others.reduce((n, h) => n + pips(h), 0);

/** Who wins a cierre each for themselves, and the points; null on a tie (D6.3, D6.4, D7.2). */
export function cierre(hands: Tile[][]): { winner: number; points: number } | null {
  const totals = hands.map(pips);
  const low = Math.min(...totals);
  if (totals.filter((x) => x === low).length > 1) return null;
  return {
    winner: totals.indexOf(low),
    points: totals.reduce((n, x) => n + x - low, 0),
  };
}

/** The numbers left at both ends if `t` goes at a side. */
export function endsAfter(line: Tile[], t: Tile, side: "left" | "right"): [number, number] {
  const [l, r] = endsOf(line);
  const joined = side === "left" ? l : r;
  if (!has(t, joined)) throw new Error("that tile doesn't fit there");
  const open = t.a === joined ? t.b : t.a;
  return side === "left" ? [open, r] : [l, open];
}
