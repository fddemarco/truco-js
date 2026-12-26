/** What every victory scene is. */
import type { Character } from "$lib/avatar/avatar";
import beat from "./beat.json";
import { AVATAR, come, from, taken } from "./build";
import { stand, type Body } from "./figure";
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

/** One avatar's scene: one pose, with something that moves around. Its expression is drawn. */
export interface Scene {
  character: Character;
  words: Word[];
  body: Body;
  /** It appears little by little in its place, instead of coming from below. */
  fades?: boolean;
  /** What is around the avatar at a second. */
  around: (t: number, view: View) => Pose;
}

/** How long any scene is (ms), and when its word is said (s). */
export const { ms: MS, line: LINE } = beat;
/** A second at which everything is in its place. */
export const BUILT = 3.6;

/** From this far below nothing of the avatar is seen, not even a hat. */
const FAR = 960;

/** Where everything is at a second: what is around comes part by part, and then the avatar, which
 *  is bent into its pose as it comes (`taken`, in build.ts). */
export function poseOf(scene: Scene, t: number, view: View): Pose {
  const { tilt = 0, lift = 0 } = scene.body;
  const now = taken(t);
  const way = come(t);
  const down = (scene.fades ? 0 : FAR * (1 - way)) - lift * now;
  return {
    ...scene.around(t, view),
    character: {
      ...stand({ down, size: 1 + 0.01 * t, turn: tilt * now }),
      ...from(t, AVATAR),
      fade: scene.fades ? way : 1,
    },
  };
}

/** A window at least this wide, in units, always shows the whole avatar. */
const ROOM = 760;
export function viewOf(width: number, height: number): View {
  const high = Math.max(900, (ROOM * height) / Math.max(1, width));
  return { wide: (high * width) / Math.max(1, height), top: 900 - high, tall: height > width };
}
