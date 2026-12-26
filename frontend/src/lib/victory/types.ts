/** What every victory scene is. */
import type { Character } from "$lib/avatar/avatar";
import beat from "./beat.json";
import { puppet, stand, type Body } from "./puppet";
import { AVATAR, beats, from, rise, taken } from "./build";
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

/** One of the things that an avatar says out loud, in English in every language and never written
 *  on the screen: `id` names its sound. */
export interface Word {
  id: string;
  says: string;
}

/** One avatar's scene: one expression and one pose, with something that moves around. */
export interface Scene {
  character: Character;
  words: Word[];
  body: Body;
  /** What is around the avatar at a second. */
  around: (t: number, view: View) => Pose;
}

/** How long any scene is (ms), and when its word is said (s). */
export const { ms: MS, line: LINE } = beat;
/** A second at which everything is in its place. */
export const BUILT = 3.6;

/** The scene at a second: what is around comes part by part, then the avatar, standing straight, and
 *  then it takes its pose. */
export function poseOf(scene: Scene, t: number, view: View): Pose {
  const { tilt = 0, lift = 0, hop = 0, long } = scene.body;
  const now = taken(t, long);
  const down = rise(t, AVATAR, 720) - lift * now - hop * beats(t, long);
  return {
    ...puppet(scene.body, now),
    ...scene.around(t, view),
    character: { ...stand({ down, size: 1 + 0.01 * t, turn: tilt * now }), ...from(t, AVATAR) },
  };
}

/** A window at least this wide, in units, always shows the whole avatar. */
const ROOM = 710;
export function viewOf(width: number, height: number): View {
  const high = Math.max(900, (ROOM * height) / Math.max(1, width));
  return { wide: (high * width) / Math.max(1, height), top: 900 - high, tall: height > width };
}
