/**
 * How the cups move, in table units, whatever draws them (the 3D scene or the flat table).
 * The promises of the rules about being able to follow a cup (B2.3 to B2.5) are kept here, so
 * they are tested here (`bolita.test.ts`).
 */
import { FARTHEST, type Step, type Swap } from "./game";

/** Between the middles of neighbouring cups. */
export const GAP = 2.5;
/** A cup's widest part, its mouth on the mat. */
export const CUP_WIDTH = 1.82;
/** One frame never moves the shuffle on by more than this: a stutter slows it down (B2.4). */
export const MAX_FRAME_S = 1 / 30;

export interface Spot {
  x: number;
  z: number;
}

/** The middle of the table is x = 0. */
export const placeX = (place: number, cups: number): number => (place - (cups - 1) / 2) * GAP;

const easeSwap = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);

const reachOf = ({ a, b }: Swap) => ((b - a) * GAP) / 2;

/** How far in front or behind the cups pass: enough to clear the ones standing between. */
const depthOf = (reach: number) => Math.min(1.2 + reach * 0.32, 2.2);

/** Where a swap's two cups are at `t` (0 to 1): the one leaving `a`, then the one leaving `b`. */
export function swapAt(swap: Swap, t: number, cups: number): [Spot, Spot] {
  const reach = reachOf(swap);
  const middle = (placeX(swap.a, cups) + placeX(swap.b, cups)) / 2;
  const depth = (swap.front ? 1 : -1) * depthOf(reach);
  const angle = easeSwap(t) * Math.PI;
  const [x, z] = [Math.cos(angle) * reach, Math.sin(angle) * depth];
  return [
    { x: middle - x, z },
    { x: middle + x, z: -z },
  ];
}

/**
 * How long a step takes: what its speed says, or longer if a cup would then move more than half
 * a gap between two frames (halfway, the eased turn runs at 2π radians per swap).
 */
export function stepSeconds({ swaps, rate }: Step): number {
  const readable = swaps.map((s) => (reachOf(s) * 2 * Math.PI * MAX_FRAME_S) / (GAP / 2));
  return Math.max(1 / rate, ...readable);
}

/** The most room a cup needs in front of its row, and behind it. */
export const DEEPEST = depthOf((FARTHEST * GAP) / 2) + CUP_WIDTH / 2;
