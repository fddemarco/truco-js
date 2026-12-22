/**
 * A game of mahjong solitaire (docs/reglamento-mahjong-solitario.md), as plain data: which
 * deal it is and what was done to it. Everything else (the faces, the tiles left, what is
 * free) follows from that, so a game is saved in a few bytes, undone by dropping its last
 * move, and checked by playing it again.
 *
 * Every function returns a new game and leaves the old one alone.
 */
import { mix, Rng } from "@juegos/lab/rng";
import {
  blockedBy,
  freePairs,
  isFree,
  shapeOf,
  type Pair,
  type Present,
  type Shape,
} from "./board";
import { dealPairs, newDeal, pairUp } from "./deal";
import { bestPair, type Hint } from "./hint";
import { isLayoutId, layoutOf, type LayoutId } from "./layouts";
import { matches, type Face } from "./tiles";

/**
 * Raise it when a seed stops giving the same deal (the layouts, the set or the dealing
 * changed): games saved before are then dropped instead of showing other tiles.
 */
export const DEAL_VERSION = 1;

export interface Game {
  v: typeof DEAL_VERSION;
  layout: LayoutId;
  seed: number;
  /** The pairs taken, in order. */
  moves: Pair[];
  /** The tiles were shuffled after this many moves, each time. */
  shuffles: number[];
  hints: number;
  /** A deal played before, from the start again: its time is no record. */
  again: boolean;
  /** Time played, in ms. */
  ms: number;
}

/** A game as it stands, worked out from its deal and moves. */
export interface Board {
  shape: Shape;
  present: Present;
  faces: Face[];
  left: number;
}

const shapes = new Map<LayoutId, Shape>();
export function shapeFor(layout: LayoutId): Shape {
  let shape = shapes.get(layout);
  if (!shape) shapes.set(layout, (shape = shapeOf(layoutOf(layout).places)));
  return shape;
}

export const randomSeed = (): number => Math.floor(Math.random() * 2 ** 32);

export function newGame(layout: LayoutId, seed = randomSeed()): Game {
  return { v: DEAL_VERSION, layout, seed, moves: [], shuffles: [], hints: 0, again: false, ms: 0 };
}

/** The same deal from the start (M5.4). */
export const restart = (game: Game): Game => ({
  ...newGame(game.layout, game.seed),
  again: true,
});

/** The faces after the nth shuffle, over the tiles left then; null when they can't be dealt. */
function shuffled(board: Board, seed: number, n: number): Face[] | null {
  const rng = new Rng(mix(seed, n + 1));
  const pairs = pairUp(
    board.faces.filter((_, t) => board.present[t]),
    rng,
  );
  return dealPairs(board.shape, board.present, pairs, rng)?.faces ?? null;
}

/** The game played again from its deal, or null when a move or a shuffle wasn't possible. */
export function boardOf(game: Game): Board | null {
  const shape = shapeFor(game.layout);
  const board: Board = {
    shape,
    present: new Uint8Array(shape.size).fill(1),
    faces: newDeal(shape, new Rng(game.seed)).faces,
    left: shape.size,
  };
  let next = 0;
  for (let i = 0; i <= game.moves.length; i++) {
    for (; game.shuffles[next] === i; next++) {
      const faces = shuffled(board, game.seed, next);
      if (!faces) return null;
      board.faces = faces;
    }
    if (i === game.moves.length) break;
    const [a, b] = game.moves[i];
    if (!canTake(board, a, b)) return null;
    board.present[a] = board.present[b] = 0;
    board.left -= 2;
  }
  return next === game.shuffles.length ? board : null;
}

/** Two different tiles, both free, that match (M2). */
export const canTake = (board: Board, a: number, b: number): boolean =>
  a !== b &&
  isFree(board.shape, board.present, a) &&
  isFree(board.shape, board.present, b) &&
  matches(board.faces[a], board.faces[b]);

export function take(game: Game, board: Board, a: number, b: number): Game | null {
  return canTake(board, a, b) ? { ...game, moves: [...game.moves, [a, b]] } : null;
}

/** A shuffle can't be undone, nor anything before it (M5.3). */
export const canUndo = (game: Game): boolean => game.moves.length > (game.shuffles.at(-1) ?? 0);

export const undo = (game: Game): Game =>
  canUndo(game) ? { ...game, moves: game.moves.slice(0, -1) } : game;

/** Deals the tiles left again so they can be cleared; null when no order can (M5.2). */
export function shuffle(game: Game, board: Board): Game | null {
  if (board.left === 0 || !shuffled(board, game.seed, game.shuffles.length)) return null;
  return { ...game, shuffles: [...game.shuffles, game.moves.length] };
}

/** A pair to take (M5.1). The same table always gets the same one. */
export const hintFor = (game: Game, board: Board): Hint | null =>
  bestPair(board.shape, board.present, board.faces, new Rng(mix(game.seed, game.moves.length)));

export const isWon = (board: Board): boolean => board.left === 0;

/** Tiles left and no pair to take (M2.4). */
export const isStuck = (board: Board): boolean =>
  board.left > 0 && freePairs(board.shape, board.present, board.faces).length === 0;

export const pairsLeft = (board: Board): number =>
  freePairs(board.shape, board.present, board.faces).length;

export const whyBlocked = (board: Board, tile: number) =>
  blockedBy(board.shape, board.present, tile);

/** A new deal played with no hint and no shuffle: only its time counts as a record (M6.2). */
export const unaided = (game: Game): boolean =>
  !game.again && game.hints === 0 && game.shuffles.length === 0;

// --- what is kept on the device ------------------------------------------------------------

const isCount = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

/** A saved game, if it is one this version can go on with. */
export function parseGame(raw: unknown): Game | null {
  if (typeof raw !== "object" || raw === null) return null;
  const g = raw as Partial<Game>;
  if (g.v !== DEAL_VERSION || !isLayoutId(g.layout) || !isCount(g.seed)) return null;
  if (typeof g.again !== "boolean" || !isCount(g.hints) || typeof g.ms !== "number" || !(g.ms >= 0))
    return null;
  if (!Array.isArray(g.shuffles) || !g.shuffles.every(isCount)) return null;
  const size = shapeFor(g.layout).size;
  const isPair = (p: unknown) =>
    Array.isArray(p) && p.length === 2 && p.every((t) => isCount(t) && t < size);
  if (!Array.isArray(g.moves) || !g.moves.every(isPair)) return null;
  const { v, layout, seed, moves, shuffles, hints, again, ms } = g as Game;
  const game: Game = { v, layout, seed, moves, shuffles, hints, again, ms };
  return boardOf(game) ? game : null;
}

/** What this device's player did on a layout. */
export interface LayoutRecord {
  won: number;
  /** The fastest unaided win, in ms. */
  best: number | null;
}
export type Records = Partial<Record<LayoutId, LayoutRecord>>;

export const recordOf = (records: Records, layout: LayoutId): LayoutRecord =>
  records[layout] ?? { won: 0, best: null };

/** The records after this game was won, and whether its time is the best one. */
export function countWin(records: Records, game: Game): { records: Records; isBest: boolean } {
  const r = recordOf(records, game.layout);
  const isBest = unaided(game) && (r.best === null || game.ms < r.best);
  return {
    records: {
      ...records,
      [game.layout]: { won: r.won + 1, best: isBest ? Math.round(game.ms) : r.best },
    },
    isBest,
  };
}

export function parseRecords(raw: unknown): Records | null {
  if (typeof raw !== "object" || raw === null) return null;
  const out: Records = {};
  for (const [id, value] of Object.entries(raw)) {
    const r = value as Partial<LayoutRecord> | null;
    if (!isLayoutId(id) || !r || !isCount(r.won)) continue;
    out[id] = { won: r.won, best: isCount(r.best) ? r.best : null };
  }
  return out;
}

/** 754000 ms is "12:34"; past an hour, "1:02:03". */
export function clock(ms: number): string {
  const s = Math.floor(ms / 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  const [h, m] = [Math.floor(s / 3600), Math.floor(s / 60) % 60];
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}
