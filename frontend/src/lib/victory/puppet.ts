/**
 * An avatar's puppet (tools/art/victories/puppet.py): any of them takes the same pose, in the
 * same units. The chin is at 270, 408 and the window's edge cuts it at about y 686.
 */
import { reach, type Place, type Point, type Pose } from "./rig";

const SHOULDER = { left: { x: 160, y: 499 }, right: { x: 385, y: 499 } };
const BONE = 140;
/** Where the hands rest, before the body. */
const REST = { left: { x: 196, y: 622 }, right: { x: 348, y: 622 } };

export type Hand = "ball" | "open" | "pinch" | "one";
const HANDS: Hand[] = ["ball", "open", "pinch", "one"];
/** `shut` is of joy. */
export type Eyes = "open" | "wide" | "shut" | "wink";
const EYES: Eyes[] = ["open", "wide", "shut", "wink"];
export type Mouth = "rest" | "grin" | "laugh" | "gape";
const MOUTHS: Mouth[] = ["rest", "grin", "laugh", "gape"];

/** A hand's place. `turn` is where its fingers point (0 is up); without it, it follows the arm. */
export type HandAt = Point & { hand?: Hand; turn?: number };

export interface Body {
  left?: HandAt;
  right?: HandAt;
  /** Degrees the head leans. */
  lean?: number;
  /** How far the face turns to a side: it is drawn over the head, which is round. */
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
  const { lean = 0, eyes = "open", mouth = "rest", brows = 0, brow = 0 } = p;
  pose.head = { turn: lean, about: [270, 425] };
  pose.face = { ...(p.look ?? { x: 0, y: 0 }) };
  for (const kind of EYES) pose[`eyes-${kind}`] = { show: kind === eyes };
  for (const kind of MOUTHS) pose[`mouth-${kind}`] = { show: kind === mouth };
  pose["brow-left"] = { y: -brows + brow * 0.12 };
  pose["brow-right"] = { y: -brows - brow, turn: -brow * 0.35, about: [290, 236] };
  return pose;
}

const SIZE = 1.24;
/** The puppet standing at the bottom of the middle of the window, `down` below its place. */
export function stand({ down, size }: { down: number; size: number }): Place {
  return { x: -270, y: 900 - 686 + down, about: [270, 686], scale: SIZE * size };
}
