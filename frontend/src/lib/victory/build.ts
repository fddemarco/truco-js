/**
 * How a scene is put together: a part or two at each beat (beat.json), which is also when the
 * tune plays a note for it (tools/victory/tunes.py). Four beats for what is around, one for the
 * avatar and the last one for its pose, just before the word.
 */
import beat from "./beat.json";
import { back, out, soft, track, type Place } from "./rig";

export const BEATS = beat.beats;
export const AVATAR = 4;
/** The avatar takes its pose. */
export const POSE = 5;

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

/** How much of its pose the avatar has taken: a quick one with a little bounce, a slow one without. */
export const taken = (t: number, long = 0.45): number =>
  track(t, [[BEATS[POSE], 0], [BEATS[POSE] + long, 1, long > 0.6 ? soft : back]]); // prettier-ignore

/** Something that beats once with the pose: 0, up to 1 and back to 0. */
export const beats = (t: number, long = 0.45): number => {
  const at = (t - BEATS[POSE]) / long;
  return at <= 0 || at >= 1 ? 0 : Math.sin(Math.PI * at);
};
