/** What every victory scene is. */
import type { Character } from "$lib/avatar/avatar";
import beat from "./beat.json";
import { puppet, stand, type Body } from "./puppet";
import { back, track, type Pose } from "./rig";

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

/** One avatar's scene: a pose and an expression, held, with something that moves around. */
export interface Scene {
  character: Character;
  words: Word[];
  body: Body;
  /** What is around the avatar at a second. */
  around: (t: number, view: View) => Pose;
}

/** How long any scene is (ms), and when its word is said (s). */
export const { ms: MS, line: LINE } = beat;

/** The scene at a second: the avatar comes up as one piece, and then only the camera moves. */
export function poseOf(scene: Scene, t: number, view: View): Pose {
  const down = track(t, [[0.06, 720], [0.34, 0, back]]); // prettier-ignore
  return {
    ...puppet(scene.body),
    ...scene.around(t, view),
    character: stand({ down, size: 1 + 0.02 * t }),
  };
}

/** A window at least this wide, in units, always shows the whole avatar. */
const ROOM = 710;
export function viewOf(width: number, height: number): View {
  const high = Math.max(900, (ROOM * height) / Math.max(1, width));
  return { wide: (high * width) / Math.max(1, height), top: 900 - high, tall: height > width };
}
