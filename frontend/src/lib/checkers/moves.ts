/**
 * Building a move with taps, and drawing one on its way. The moves themselves come from the
 * server (`view.moves`): nothing here knows a rule.
 */
import type { CheckersMove } from "./types";

/** A piece on its way: it is drawn at `at` and not at `from`, and what it jumped fades. */
export interface Moving {
  from: number;
  at: number;
  gone: readonly number[];
}

const under = (moves: readonly CheckersMove[], way: readonly number[]) =>
  moves.filter((m) => m.path.length > way.length && way.every((cell, i) => m.path[i] === cell));

/** Where the piece that has come along `way` can land next, and whether it takes by it. */
export function landings(moves: readonly CheckersMove[], way: readonly number[]) {
  const next = way.length ? under(moves, way) : [];
  const cells = (some: CheckersMove[]) => [...new Set(some.map((m) => m.path[way.length]))];
  return {
    target: cells(next.filter((m) => !m.taken.length)),
    capture: cells(next.filter((m) => m.taken.length > 0)),
  };
}

/**
 * One more tap: the piece that has come along `way` goes to `cell`, its next landing or the
 * very end of the chain. `move` is the whole move once only one is left. Null: it can't.
 */
export function onward(
  moves: readonly CheckersMove[],
  way: readonly number[],
  cell: number,
): { way: number[]; move: CheckersMove | null } | null {
  const left = under(moves, way);
  const next = left.filter((m) => m.path[way.length] === cell);
  if (next.length) return { way: [...way, cell], move: next.length === 1 ? next[0] : null };
  const ends = left.filter((m) => m.path.at(-1) === cell);
  if (ends.length !== 1) return null;
  return { way: ends[0].path.slice(0, way.length + 1), move: ends[0] };
}

/** The piece once it has made `legs` jumps of a move. */
export const movingAt = (move: CheckersMove, legs: number): Moving => ({
  from: move.path[0],
  at: move.path[legs],
  gone: move.taken.slice(0, legs),
});

/** The same for a way still being chosen. */
export function movingAlong(moves: readonly CheckersMove[], way: readonly number[]): Moving | null {
  if (way.length < 2) return null;
  const move = moves.find((m) => way.every((cell, i) => m.path[i] === cell));
  return move ? movingAt(move, way.length - 1) : null;
}

/** The pieces as they are drawn while one is on its way. */
export function drawn<P extends { cell: number }>(
  pieces: readonly P[],
  moving: Moving | null,
): (P & { gone: boolean })[] {
  return pieces.map((p) => ({
    ...p,
    cell: p.cell === moving?.from ? moving.at : p.cell,
    gone: moving?.gone.includes(p.cell) ?? false,
  }));
}
