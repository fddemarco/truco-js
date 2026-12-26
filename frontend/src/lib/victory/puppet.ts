/**
 * An avatar's puppet (tools/art/victories/puppet.py): any of them takes the same poses, in the same
 * units. The chin is at 270, 408 and the window's edge cuts it at about y 686. Its arms hang,
 * and the edge cuts them before the wrists: there are no hands. A pose is how the head and the
 * whole figure stand, and how far out the elbows are.
 */
import type { Place, Point, Pose } from "./rig";

/** `shut` is of joy. */
export type Eyes = "open" | "wide" | "shut" | "wink";
const EYES: Eyes[] = ["open", "wide", "shut", "wink"];
export type Mouth = "rest" | "grin" | "laugh" | "gape";
const MOUTHS: Mouth[] = ["rest", "grin", "laugh", "gape"];

const SHOULDER = { left: { x: 160, y: 499 }, right: { x: 385, y: 499 } };
const BONE = 140;
/** The elbows of somebody who just stands there. */
const REST = 5;

export interface Body {
  /** Its expression, from beginning to end. How high the brows go: both, or the one on the right. */
  eyes?: Eyes;
  mouth?: Mouth;
  brows?: number;
  brow?: number;
  /** The pose, which it takes once it has come. Degrees: the head, and the whole figure. */
  lean?: number;
  tilt?: number;
  /** How far the head goes down between the shoulders, or up. */
  nod?: number;
  /** How far out the elbows go, in degrees. */
  elbows?: number;
  /** How far the face turns to a side: it is drawn over the head, which is round. */
  look?: Point;
  /** How much taller it stands. */
  lift?: number;
  /** A little jump into the pose. */
  hop?: number;
  /** Seconds that it takes. */
  long?: number;
}

/** The parts of the body when so much of the pose is taken: 0 is standing straight, 1 all of it. */
export function puppet(p: Body, taken: number): Pose {
  const {
    lean = 0,
    nod = 0,
    look,
    elbows = 12,
    eyes = "open",
    mouth = "rest",
    brows = 0,
    brow = 0,
  } = p;
  const pose: Pose = {
    head: { y: nod * taken, turn: lean * taken, about: [270, 425] },
    face: { x: (look?.x ?? 0) * taken, y: (look?.y ?? 0) * taken },
    "brow-left": { y: -brows + brow * 0.12 },
    "brow-right": { y: -brows - brow, turn: -brow * 0.35, about: [290, 236] },
  };
  for (const side of ["left", "right"] as const) {
    const out = (REST + (elbows - REST) * taken) * (side === "left" ? 1 : -1);
    const turn = 90 + out;
    const scale = [1, Math.sign(out)] as const;
    const { x, y } = SHOULDER[side];
    const a = (turn * Math.PI) / 180;
    pose[`sleeve-${side}`] = { x, y, turn, scale };
    // The forearms go in as much as the elbows go out, as if to the pockets.
    const elbow = { x: x + BONE * Math.cos(a), y: y + BONE * Math.sin(a) };
    pose[`forearm-${side}`] = { ...elbow, turn: 90 - out, scale };
  }
  for (const kind of EYES) pose[`eyes-${kind}`] = { show: kind === eyes };
  for (const kind of MOUTHS) pose[`mouth-${kind}`] = { show: kind === mouth };
  return pose;
}

const SIZE = 1.24;
/** The puppet standing at the bottom of the middle of the window, `down` below its place. */
export function stand({ down, size, turn }: { down: number; size: number; turn: number }): Place {
  return { x: -270, y: 900 - 686 + down, about: [270, 686], scale: SIZE * size, turn };
}
