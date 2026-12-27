/**
 * How a scene is put together: a part or two at each beat (beat.json), which is also when the
 * tune plays a note for it (tools/victory/tunes.py). Four beats for what is around, one for the
 * avatar and the last one for a touch around it, just before the word.
 */
import beat from "./beat.json";
import { back, out, track, type Place } from "./rig";

export const BEATS = beat.beats;
export const AVATAR = 4;
/** The last touch around it, while it settles in its pose. */
export const TOUCH = 5;

/** Not there until its beat (or `later` seconds after it). */
export const from = (t: number, n: number, later = 0): Place => ({ show: t >= BEATS[n] + later });

/** How far it still is from its place, from `far` to 0: it comes with a little bounce. */
export const rise = (t: number, n: number, far: number, later = 0): number =>
  track(t, [[BEATS[n] + later, far], [BEATS[n] + later + 0.5, 0, back]]); // prettier-ignore

/** The same without the bounce, and slower: for what is big or far away. */
export const glide = (t: number, n: number, far: number, long = 0.9): number =>
  track(t, [[BEATS[n], far], [BEATS[n] + long, 0, out]]); // prettier-ignore

/** Its size, from nothing to 1. */
export const pop = (t: number, n: number, later = 0): number =>
  track(t, [[BEATS[n] + later, 0.001], [BEATS[n] + later + 0.4, 1, back]]); // prettier-ignore

/** How much of its way in the avatar has done, from 0 to 1, and how much of its pose it has taken.
 *  It takes it as it comes, a little behind, so that both are one slow movement without a stop. */
export const come = (t: number): number =>
  track(t, [[BEATS[AVATAR], 0], [BEATS[AVATAR] + 1.2, 1]]); // prettier-ignore
export const taken = (t: number): number =>
  track(t, [[BEATS[AVATAR] + 0.25, 0], [BEATS[AVATAR] + 1.6, 1]]); // prettier-ignore

/** From this far below nothing of the avatar is seen, not even a hat. */
const FAR = 960;

/** The ways in which an avatar can come, any of them to any scene: how far below its place it is
 *  and how much of it is seen, when it has done `way` of its way (`come`). A new one goes here. */
export const ENTRANCES = {
  /** It appears in its place, little by little. */
  fade: (way: number) => ({ below: 0, seen: way }),
  /** It comes up from under the window. */
  beneath: (way: number) => ({ below: FAR * (1 - way), seen: 1 }),
};
export type Entrance = keyof typeof ENTRANCES;
