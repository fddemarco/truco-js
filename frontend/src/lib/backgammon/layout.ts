/**
 * Where everything lies on the board, for whatever draws it: the 3D table (`scene.ts`) and the
 * flat one (`Board.svelte`). A checker is 1 wide.
 *
 * The board is laid out for a wide window: the near player's home is at the bottom right and
 * their checkers go around towards it, `x` to the right and `z` towards them. In a tall window
 * it stands on its end (`turnTall`): the home stays at the bottom right, and each point is a row.
 */
import { BAR, OFF } from "./rules";

/** The near player, or the one across the board. */
export type Side = 0 | 1;

export const PITCH = 1.12;
export const BAR_W = 1.4;
/** From the middle to the end of the points, and to the edge the checkers start from. */
export const HALF_W = BAR_W / 2 + 6 * PITCH;
export const HALF_D = 5.9;
export const FRAME = 0.45;
/** The troughs at the end, where the checkers borne off stand on their edges. */
export const OFF_W = 1.25;
export const OFF_X = HALF_W + FRAME + OFF_W / 2;
export const RIGHT = OFF_X + OFF_W / 2 + FRAME;
export const LEFT = -HALF_W - FRAME;
export const THICK = 0.28;
/** Checkers side by side on a point before the next one goes on top. */
const ROW = 5;

export interface Spot {
  x: number;
  z: number;
  /** How many checkers it lies on. */
  layer: number;
  /** On its edge, in the trough. */
  edge?: boolean;
}

/** The near player's number of a point of `side`, and back. */
export const nearly = (side: Side, point: number): number => (side ? BAR - point : point);

/** The middle of a point's column, by the near player's number. */
export function columnOf(point: number): number {
  const col = point <= 12 ? 12 - point : point - 13;
  return col < 6
    ? -HALF_W + (col + 0.5) * PITCH
    : BAR_W / 2 + (col - 6 + 0.5) * PITCH;
}

/** Where checker `i` (from 0) of a point of `side` lies. */
export function spotOf(side: Side, point: number, i: number): Spot {
  const edge = side ? -1 : 1; // the near player's things are nearer
  if (point === OFF)
    return { x: OFF_X, z: edge * (HALF_D - 0.35 - i * (THICK + 0.05)), layer: 0, edge: true };
  // On the bar, from the middle out: the cube's place is the very middle.
  if (point === BAR) return { x: 0, z: edge * (1.25 + (i % 4)), layer: Math.floor(i / 4) };
  const near = nearly(side, point);
  const layer = Math.floor(i / ROW);
  const along = HALF_D - 0.55 - (i % ROW) - (layer % 2) * 0.5;
  return { x: columnOf(near), z: near <= 12 ? along : -along, layer };
}

/** What lies at a place of the board, by the numbers of `side`; null outside. */
export function pointAt(side: Side, x: number, z: number): number | null {
  if (Math.abs(z) > HALF_D + FRAME) return null;
  if (x > HALF_W + FRAME / 2) return x < RIGHT ? OFF : null;
  if (Math.abs(x) < BAR_W / 2) return BAR;
  if (Math.abs(x) > HALF_W + FRAME) return null;
  const col =
    x < 0
      ? Math.floor((x + HALF_W) / PITCH)
      : 6 + Math.floor((x - BAR_W / 2) / PITCH);
  const near = Math.min(11, Math.max(0, col));
  return nearly(side, z >= 0 ? 12 - near : 13 + near);
}

/** A place of the board in a window of that shape, and back: it is its own inverse. */
export const turnTall = (tall: boolean, x: number, z: number): [x: number, z: number] =>
  tall ? [z, x] : [x, z];
