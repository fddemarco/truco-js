/**
 * Which tiles are free (M2.1), and pairs of them, on any layout. A tile is its index in the
 * layout's places. `present` says which are still on the table: 1 or 0 per tile, a typed array
 * so the hint can play thousands of games to the end (hint.ts).
 */
import type { Place } from "./layouts";
import { groupOf, type Face } from "./tiles";

/** What can block each tile: the ones on top of it, and beside it on each side. */
export interface Shape {
  size: number;
  above: readonly (readonly number[])[];
  left: readonly (readonly number[])[];
  right: readonly (readonly number[])[];
}

export type Present = Uint8Array;

export function shapeOf(places: readonly Place[]): Shape {
  const near = (test: (p: Place, q: Place) => boolean) =>
    places.map((p) => places.flatMap((q, j) => (test(p, q) ? [j] : [])));
  return {
    size: places.length,
    above: near((p, q) => q.z > p.z && Math.abs(q.x - p.x) < 2 && Math.abs(q.y - p.y) < 2),
    left: near((p, q) => q.z === p.z && q.x === p.x - 2 && Math.abs(q.y - p.y) < 2),
    right: near((p, q) => q.z === p.z && q.x === p.x + 2 && Math.abs(q.y - p.y) < 2),
  };
}

const any = (tiles: readonly number[], present: Present) => {
  for (const t of tiles) if (present[t]) return true;
  return false;
};

/** Nothing on top of it, and its left or its right side open (M2.1). */
export const isFree = (shape: Shape, present: Present, tile: number): boolean =>
  present[tile] === 1 &&
  !any(shape.above[tile], present) &&
  (!any(shape.left[tile], present) || !any(shape.right[tile], present));

/** Why a tile can't be taken, to say so: covered, or closed in on both sides. */
export function blockedBy(shape: Shape, present: Present, tile: number): "above" | "sides" | null {
  if (any(shape.above[tile], present)) return "above";
  return isFree(shape, present, tile) ? null : "sides";
}

export function freeTiles(shape: Shape, present: Present): number[] {
  const out: number[] = [];
  for (let t = 0; t < shape.size; t++) if (isFree(shape, present, t)) out.push(t);
  return out;
}

export type Pair = readonly [number, number];

/** Every pair that can be taken now (M2.2). */
export function freePairs(shape: Shape, present: Present, faces: readonly Face[]): Pair[] {
  const free = freeTiles(shape, present);
  const out: Pair[] = [];
  for (let i = 0; i < free.length; i++)
    for (let j = i + 1; j < free.length; j++)
      if (groupOf(faces[free[i]]) === groupOf(faces[free[j]])) out.push([free[i], free[j]]);
  return out;
}
