/** Tiburón's puppet (static/victory/tiburon.svg), in the units of his portrait. */
import { reach, type Point, type Pose } from "./rig";
import type { Mouth } from "./scene";

const SHOULDER = { left: { x: 160, y: 499 }, right: { x: 385, y: 499 } };
const BONE = 140;
/** Where the hands hold the cards. */
export const HOLD = { left: { x: 218, y: 603 }, right: { x: 311, y: 603 } };

export type Hand = "ball" | "open" | "pinch" | "one";
const HANDS: Hand[] = ["ball", "open", "pinch", "one"];

export interface Tiburon {
  left: Point & { hand?: Hand; turn?: number };
  right: Point & { hand?: Hand; turn?: number };
  /** Degrees the head leans, and how far it goes. */
  lean?: number;
  nod?: number;
  /** How far the face turns to a side: it moves over the head, which is round. */
  look?: Point;
  /** Where the eyes look, sideways. */
  gaze?: number;
  eyes?: "open" | "shut" | "wink";
  mouth?: Mouth | "grin";
  /** The brow on the right goes up. */
  brow?: number;
  tie?: number;
  toothpick?: number;
  cards?: number;
}

export function tiburon(p: Tiburon): Pose {
  const pose: Pose = {};
  for (const side of ["left", "right"] as const) {
    const { hand = "ball", turn, ...to } = p[side];
    const arm = reach(SHOULDER[side], to, BONE, BONE, side === "left" ? -1 : 1);
    pose[`sleeve-${side}`] = { ...SHOULDER[side], turn: arm.upper };
    pose[`forearm-${side}`] = { ...arm.elbow, turn: arm.fore };
    // The hand follows the arm; its drawing points up.
    pose[`hand-${side}`] = {
      ...arm.hand,
      turn: turn ?? arm.fore + 90,
      scale: side === "left" ? 1 : [-1, 1],
    };
    for (const kind of HANDS) pose[`${kind}-${side}`] = { show: kind === hand };
    if (side === "right") pose.fan = { ...arm.hand, y: arm.hand.y - 10, turn: 0 };
  }
  for (let i = 1; i <= 3; i++) pose[`card-${i}`] = { show: i > 3 - (p.cards ?? 3) };
  const { lean = 0, nod = 0, gaze = 0, eyes = "open", mouth = "rest", brow = 0 } = p;
  const look = p.look ?? { x: 0, y: 0 };
  pose.head = { y: nod, turn: lean, about: [272, 425] };
  pose.face = { ...look };
  pose.strand = { turn: -lean * 0.6 - look.x * 0.15, about: [312, 122] };
  pose["eyes-open"] = { show: eyes === "open" };
  pose["eyes-shut"] = { show: eyes === "shut" };
  pose.wink = { show: eyes === "wink" };
  pose["iris-left"] = pose["iris-right"] = { x: gaze };
  pose["brow-right"] = { y: -brow, turn: -brow * 0.35, about: [290, 236] };
  pose["brow-left"] = { y: brow * 0.12 };
  for (const kind of ["rest", "a", "e", "o", "grin"])
    pose[`mouth-${kind}`] = { show: kind === mouth };
  // It hangs from the corner of the mouth, which a grin pulls up.
  const corner = mouth === "grin" ? { x: 32, y: -8 } : {};
  pose.toothpick = { ...corner, turn: p.toothpick ?? 0, about: [312, 330] };
  pose.tie = { turn: p.tie ?? 0, about: [272, 440] };
  return pose;
}
