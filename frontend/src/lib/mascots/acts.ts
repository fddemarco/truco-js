/**
 * What a pet can do on the home screen, and how each one is (`Manner`), for its own file in
 * `pets/`. Pure: home.ts plans with it, and PetLife.svelte draws it.
 */
import type { Mood, Pose, Stay } from "./visits";

/** Somewhere on the page: its own place, a box's top edge (0 to 1 along it), or a point in px. */
export type Place = "home" | Edge | Point;
export interface Edge {
  box: string;
  /** Where its head is; `up` on the box, the middle of all of it. */
  along: number;
  up?: boolean;
}
export interface Point {
  x: number;
  y: number;
}
export const isEdge = (place: Place | undefined): place is Edge =>
  typeof place === "object" && "box" in place;

/** In a box: all of it out, only the eyes over the edge, or out of sight. */
export type Depth = "out" | "eyes" | "down";

export interface HomeStep {
  pose: Pose;
  mood: Mood;
  /** How long it lasts; a walk lasts what its way takes. */
  ms?: number;
  /** It goes there: walking, or by itself inside the boxes when it is `down`. */
  to?: Place;
  depth?: Depth;
  /** The box it is in moves: it got in, or out. */
  shakes?: boolean;
  /** The dog's ball, thrown there. */
  ball?: Place;
  /** The match beside the cat: how many times she has pushed it. The third one is its end. */
  match?: 0 | 1 | 2 | 3;
}

/** The page as it is now: the boxes in sight, and which of them have room on top to be sat on. */
export interface Room {
  /** Its own place is in sight. */
  home: boolean;
  hides: readonly Edge[];
  tops: readonly Edge[];
  /** How far it can go to the sides of its place, in px. */
  walk: readonly Point[];
}

/** One of the things it does. Null when the page has no room for it. */
export type Act = (me: Manner, room: Room, luck: () => number) => HomeStep[] | null;

export interface Manner {
  /** As it is when it does nothing. */
  calm: Mood;
  walking: Mood;
  /** In its own widths, a second. */
  speed: number;
  /** How it sleeps. */
  asleep: Pose;
  /** Found in a box, and found for the last time. */
  found: Mood;
  beaten: [Pose, Mood];
  /** What it does in its place between one thing and the next, in turn. */
  rests: HomeStep[][];
  /** What it does when it is called and gets there. */
  called: HomeStep;
  /** It is called by throwing it a ball. */
  ball?: boolean;
  /** Tapped in the middle of `now`, for the `taps`-th time (from 0). Null: nothing changes. */
  tapped: (now: HomeStep, taps: number) => Stay[] | null;
  acts: Act[];
}

export const stay = (
  pose: Pose,
  mood: Mood,
  ms: number,
  more: Partial<HomeStep> = {},
): HomeStep & Stay => ({ pose, mood, ms, ...more });

/** How long a pet's trick takes. */
const TRICK_MS = 2600;

/** A pet's manner, from what it has of its own: most are calm, sleep sitting and have a trick. */
export function manner(own: Partial<Manner> & Pick<Manner, "speed" | "acts">): Manner {
  const calm = own.calm ?? "gaze";
  const asleep = own.asleep ?? "sit";
  return {
    calm,
    walking: calm,
    asleep,
    found: "happy",
    beaten: ["sit", "trick"],
    rests: [[stay("sit", calm, 7000)], [stay(asleep, "sleep", 11_000), stay("sit", calm, 2000)]],
    called: stay("sit", "trick", TRICK_MS),
    tapped: ({ mood }, taps) => {
      if (mood === "happy" || mood === "trick") return null;
      return taps % 2 ? [stay("sit", "trick", TRICK_MS)] : [stay("sit", "happy", 2600)];
    },
    ...own,
  };
}

/* ---------- Pieces ---------- */

export const walk = (me: Manner, to: Place, more: Partial<HomeStep> = {}): HomeStep => ({
  pose: "walk",
  mood: me.walking,
  to,
  ...more,
});
export const calm = (me: Manner, ms: number, more: Partial<HomeStep> = {}) =>
  stay("sit", me.calm, ms, more);
/** From the edge of a box to its inside. */
const getIn = (me: Manner) => [
  calm(me, 700, { depth: "down", shakes: true }),
  calm(me, 1100, { depth: "down" }),
];
export const peek = (me: Manner, ms: number) => calm(me, ms, { depth: "eyes" });
export const duck = (me: Manner) => calm(me, 500, { depth: "down" });
/** Out of sight, it turns up in another one. */
export const turnUp = (me: Manner, at: Edge) =>
  calm(me, 700, { to: at, depth: "down", shakes: true });
export const getOut = (me: Manner) => calm(me, 800, { depth: "out", shakes: true });

export const other = <T>(all: readonly T[], not: T | undefined, luck: number): T | undefined => {
  const left = all.filter((one) => one !== not);
  return left[Math.min(left.length - 1, Math.floor(luck * left.length))];
};

/* ---------- What it does ---------- */

export const hide: Act = (me, room, luck) => {
  const first = other(room.hides, undefined, luck());
  if (!first) return null;
  const second = other(room.hides, first, luck());
  return [
    walk(me, first),
    ...getIn(me),
    peek(me, 5000),
    duck(me),
    ...(second ? [turnUp(me, second), peek(me, 6000), duck(me)] : []),
    getOut(me),
    walk(me, "home"),
  ];
};
/** Up on a box, for `there`. */
export const top =
  (there: (me: Manner) => HomeStep[]): Act =>
  (me, room, luck) => {
    const at = other(room.tops, undefined, luck());
    return at ? [walk(me, at), ...there(me), walk(me, "home")] : null;
  };
export const nap = top((me) => [stay(me.asleep, "sleep", 14_000), calm(me, 2500)]);
/** Its trick, twice: up on a box, or in its place when there is no room on any. */
export const showOff: Act = (me, room, luck) => {
  const trick = [
    calm(me, 900),
    stay("sit", "trick", TRICK_MS),
    calm(me, 1800),
    stay("sit", "trick", TRICK_MS),
    calm(me, 1500),
  ];
  return top(() => trick)(me, room, luck) ?? trick;
};
export const stroll: Act = (me, room, luck) => {
  const to = other(room.walk, undefined, luck());
  return to ? [walk(me, to), calm(me, 3500), walk(me, "home")] : null;
};
