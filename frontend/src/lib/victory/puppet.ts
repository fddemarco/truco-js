/**
 * An avatar's puppet (tools/art/victories/puppet.py): any of them takes the same pose, in the
 * same units. The chin is at 270, 408 and the window's edge cuts it at about y 686.
 */
import { back, into, out, reach, track, type Place, type Point, type Pose } from "./rig";
import type { View } from "./types";

const SHOULDER = { left: { x: 160, y: 499 }, right: { x: 385, y: 499 } };
const BONE = 140;
/** Where the hands rest, before the body. */
export const REST = { left: { x: 196, y: 622 }, right: { x: 348, y: 622 } };

export type Hand = "ball" | "open" | "pinch" | "one";
const HANDS: Hand[] = ["ball", "open", "pinch", "one"];
/** `shut` is of joy; `blink`, only closed. */
export type Eyes = "open" | "wide" | "shut" | "blink" | "wink" | "narrow";
const EYES: Eyes[] = ["open", "wide", "shut", "blink", "wink", "narrow"];
export type Mouth = "rest" | "grin" | "open" | "bite" | "laugh" | "gape";
const MOUTHS: Mouth[] = ["rest", "grin", "open", "bite", "laugh", "gape"];

/** A hand's place. `turn` is where its fingers point (0 is up); without it, it follows the arm. */
export type HandAt = Point & { hand?: Hand; turn?: number };

export interface Body {
  left?: HandAt;
  right?: HandAt;
  /** Degrees the head leans, and how far it goes down. */
  lean?: number;
  nod?: number;
  /** How far the face turns to a side: it moves over the head, which is round. */
  look?: Point;
  eyes?: Eyes;
  mouth?: Mouth;
  /** How high the brows go: both, or the one on the right. */
  brows?: number;
  brow?: number;
}

export function puppet(p: Body): Pose {
  const pose: Pose = {};
  for (const side of ["left", "right"] as const) {
    const { hand = "ball", turn, ...to }: HandAt = p[side] ?? REST[side];
    const arm = reach(SHOULDER[side], to, BONE, BONE, side === "left" ? -1 : 1);
    pose[`sleeve-${side}`] = { ...SHOULDER[side], turn: arm.upper };
    pose[`forearm-${side}`] = { ...arm.elbow, turn: arm.fore };
    // The hand follows the arm; its drawing points up.
    const way = turn ?? arm.fore + 90;
    pose[`hand-${side}`] = { ...arm.hand, turn: way, scale: side === "left" ? 1 : [-1, 1] };
    // What it holds stands up by itself, unless the scene turns it.
    pose[`prop-${side}`] = { ...arm.hand };
    for (const kind of HANDS) pose[`${kind}-${side}`] = { show: kind === hand };
  }
  const { lean = 0, nod = 0, eyes = "open", mouth = "rest", brows = 0, brow = 0 } = p;
  pose.head = { y: nod, turn: lean, about: [270, 425] };
  pose.face = { ...(p.look ?? { x: 0, y: 0 }) };
  for (const kind of EYES) pose[`eyes-${kind}`] = { show: kind === eyes };
  for (const kind of MOUTHS) pose[`mouth-${kind}`] = { show: kind === mouth };
  pose["brow-left"] = { y: -brows + brow * 0.12 };
  pose["brow-right"] = { y: -brows - brow, turn: -brow * 0.35, about: [290, 236] };
  return pose;
}

export interface Stand {
  /** The avatar's middle in the window. */
  x: number;
  size?: number;
  /** How far below its place it is. */
  down?: number;
  /** Wider and shorter (over 0) or thinner and taller (under it), from its base. */
  squash?: number;
  turn?: number;
  show?: boolean;
}

const SIZE = 1.24;
/** The puppet standing at the bottom of the window. */
export function stand({ x, size = 1, down = 0, squash = 0, turn = 0, show = true }: Stand): Place {
  const s = SIZE * size;
  const about = [270, 686] as const;
  return { x: x - 270, y: 900 - 686 + down, turn, about, scale: [s * (1 + squash), s * (1 - squash)], show }; // prettier-ignore
}

/** Where a point of the puppet is in the window. */
export const onStage = (p: Point, { x, size = 1, down = 0 }: Stand): Point => ({
  x: x + (p.x - 270) * SIZE * size,
  y: 900 + down + (p.y - 686) * SIZE * size,
});

export interface Shutter {
  /** Shut since, the scene seen since, shut again since, and the table seen since. */
  shut: number;
  on: number;
  close: number;
  open: number;
}

/**
 * The cover's hole closes on the table and opens on the scene, and the other way round at the
 * end. `to` is where it closes, `spin` how much it turns on its way, and `long` how long it takes.
 */
export function shutter(
  t: number,
  { shut, on, close, open }: Shutter,
  view: View,
  to: Point = { x: 0, y: (view.top + 900) / 2 },
  spin = 0,
  long = 0.36,
  /** How near its middle the hole's edge is at the nearest. */
  inner = 70,
): Pose {
  const far = (Math.hypot(view.wide / 2 + Math.abs(to.x), 900 - view.top) / inner) * 1.05;
  const hole = track(t, [
    [0, far], [shut, 0, out], [on, 0], [on + long, far, into],
    [close - long, far], [close, 0, out], [open, 0], [open + long, far, into],
  ]); // prettier-ignore
  const dark = (t >= shut && t < on) || (t >= close && t < open);
  return {
    ...seen(t, { shut, close }),
    cover: { ...to, scale: Math.max(0.002, hole), turn: spin * hole, show: !dark && hole < far },
    shut: { show: dark },
  };
}

/** The scene is there from when the window is covered until it is again. */
export const seen = (t: number, { shut, close }: Pick<Shutter, "shut" | "close">): Pose => ({
  world: { show: t >= shut && t < close },
});

/** It comes up from under the window, and goes a little past its place. */
export const rises = (t: number, at: number, long = 0.4): number =>
  track(t, [[at, 760], [at + long, 0, back]]); // prettier-ignore
export const blinks = (t: number, ...at: number[]): boolean => at.some((b) => t >= b && t < b + 0.1); // prettier-ignore
