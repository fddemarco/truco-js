/** What every victory scene is. */
import type { Character } from "$lib/avatar/avatar";
import type { Pose } from "./rig";

/**
 * The window in the scene's units: x goes from -wide/2 to wide/2, and y from `top` (0 or less, on
 * a tall window) to 900, at the bottom.
 */
export interface View {
  wide: number;
  top: number;
  /** Taller than wide: a phone. */
  tall: boolean;
}

export interface SceneTimes {
  ms: number;
  /** What the avatar says, in Spanish in every language, and what it means for the rest. */
  says: string;
  translated: string;
}

/** A mouth from a moment on: the voice says which (tools/victory/sounds.py). */
export type Mouth = "rest" | "a" | "e" | "o";
export type Speech = readonly (readonly [at: number, mouth: Mouth])[];

export interface Scene extends SceneTimes {
  id: string;
  character: Character;
  /** Seconds: when the name comes, when the words do, and when both go. */
  title: number;
  line: number;
  gone: number;
  /** The avatar's middle in this window (x), so the words know the room they have. */
  at: (view: View) => number;
  pose: (t: number, view: View) => Pose;
}

export function mouthAt(speech: Speech, t: number): Mouth {
  let now: Mouth = "rest";
  for (const [at, mouth] of speech) {
    if (at > t) break;
    now = mouth;
  }
  return now;
}

/** A window at least this wide, in units, always shows the whole avatar. */
const ROOM = 640;
export function viewOf(width: number, height: number): View {
  const high = Math.max(900, (ROOM * height) / Math.max(1, width));
  return { wide: (high * width) / Math.max(1, height), top: 900 - high, tall: height > width };
}
