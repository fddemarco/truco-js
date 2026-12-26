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

/** One of the things that an avatar says out loud, in English in every language and never written
 *  on the screen: `id` names its sound. */
export interface Word {
  id: string;
  says: string;
}

/** One avatar's scene: always the same moves, with one of its words. */
export interface Scene {
  character: Character;
  ms: number;
  words: Word[];
  /** Seconds: when the word is said, and when its pose ends. */
  line: number;
  gone: number;
  pose: (t: number, view: View) => Pose;
}

/** A window at least this wide, in units, always shows the whole avatar. */
const ROOM = 640;
export function viewOf(width: number, height: number): View {
  const high = Math.max(900, (ROOM * height) / Math.max(1, width));
  return { wide: (high * width) / Math.max(1, height), top: 900 - high, tall: height > width };
}
