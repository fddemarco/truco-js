/**
 * What a pet does on the home screen, between the matchboxes. Pure: PetLife.svelte measures the
 * page and draws it.
 *
 * It lives in its place under the title, and every few seconds it does something else (`ACTS`, in
 * turn): it hides in a box, gets up on one, plays, goes for a walk. In a box it is found with a tap,
 * and hides in another. A tap on the bare table calls it. It walks over anything, but it only stops
 * where it covers nothing, but for its eyes over a box's edge.
 */
import type { Box, Mood, Pet, Pose, Stay } from "./visits";

/** Somewhere on the page: its own place, a box's top edge (0 to 1 along it), or a point in px. */
export type Place = "home" | Edge | Point;
export interface Edge {
  box: string;
  along: number;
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

interface Manner {
  /** As it is when it does nothing. */
  calm: Mood;
  walking: Mood;
  /** In its own widths, a second. */
  speed: number;
  /** Found in a box, and found for the last time. */
  found: Mood;
  beaten: [Pose, Mood];
  /** What it does in its place between one thing and the next, in turn. */
  rests: HomeStep[][];
  /** What it does when it is called and gets there. */
  called: HomeStep;
  acts: Act[];
}

const stay = (pose: Pose, mood: Mood, ms: number, more: Partial<HomeStep> = {}): HomeStep => ({
  pose,
  mood,
  ms,
  ...more,
});

/** Times it has to be found in a row before it gives up. */
export const FINDS = 3;

/* ---------- Pieces ---------- */

const walk = (who: Pet, to: Place, more: Partial<HomeStep> = {}): HomeStep => ({
  pose: "walk",
  mood: MANNERS[who].walking,
  to,
  ...more,
});
const calm = (who: Pet, ms: number, more: Partial<HomeStep> = {}) =>
  stay("sit", MANNERS[who].calm, ms, more);
/** From the edge of a box to its inside. */
const getIn = (who: Pet) => [
  calm(who, 700, { depth: "down", shakes: true }),
  calm(who, 1100, { depth: "down" }),
];
const peek = (who: Pet, ms: number) => calm(who, ms, { depth: "eyes" });
const duck = (who: Pet) => calm(who, 500, { depth: "down" });
/** Out of sight, it turns up in another one. */
const turnUp = (who: Pet, at: Edge) => calm(who, 700, { to: at, depth: "down", shakes: true });
const getOut = (who: Pet) => calm(who, 800, { depth: "out", shakes: true });

const other = <T>(all: readonly T[], not: T | undefined, luck: number): T | undefined => {
  const left = all.filter((one) => one !== not);
  return left[Math.min(left.length - 1, Math.floor(luck * left.length))];
};

/* ---------- What it does ---------- */

/** Null when the page has no room for it. */
type Act = (who: Pet, room: Room, luck: () => number) => HomeStep[] | null;

const hide: Act = (who, room, luck) => {
  const first = other(room.hides, undefined, luck());
  if (!first) return null;
  const second = other(room.hides, first, luck());
  return [
    walk(who, first),
    ...getIn(who),
    peek(who, 5000),
    duck(who),
    ...(second ? [turnUp(who, second), peek(who, 6000), duck(who)] : []),
    getOut(who),
    walk(who, "home"),
  ];
};
/** Up on a box, for `there`. */
const top =
  (there: HomeStep[]): Act =>
  (who, room, luck) => {
    const at = other(room.tops, undefined, luck());
    return at ? [walk(who, at), ...there, walk(who, "home")] : null;
  };
const stroll: Act = (who, room, luck) => {
  const to = other(room.walk, undefined, luck());
  return to ? [walk(who, to), calm(who, 3500), walk(who, "home")] : null;
};
const fetch: Act = (who, room, luck) => {
  const to = other(room.walk, undefined, luck());
  return to
    ? [
        calm(who, 500, { ball: to }),
        walk(who, to, { ball: to }),
        stay("bow", "play", 5000),
        walk(who, "home"),
      ]
    : null;
};
/** She pushes a match off the box, looking at you all the while. */
const pushMatch = top([
  stay("sit", "gaze", 1800, { match: 0 }),
  stay("sit", "swat", 600, { match: 1 }),
  stay("sit", "gaze", 1400, { match: 1 }),
  stay("sit", "swat", 600, { match: 2 }),
  stay("sit", "gaze", 2200, { match: 2 }),
  stay("sit", "swat", 900, { match: 3 }),
  stay("sit", "gaze", 3000),
  stay("lie", "sleep", 9000),
]);
const nap = top([stay("lie", "sleep", 14_000), stay("sit", "gaze", 2500)]);

export const MANNERS: Record<Pet, Manner> = {
  cat: {
    calm: "gaze",
    walking: "walk",
    speed: 0.62,
    found: "fangs",
    beaten: ["lie", "peek"],
    rests: [[stay("sit", "gaze", 7000)], [stay("lie", "sleep", 10_000), stay("sit", "gaze", 2000)]],
    called: stay("sit", "gaze", 5000),
    acts: [hide, pushMatch, stroll],
  },
  dog: {
    calm: "wait",
    walking: "wait",
    speed: 1.15,
    found: "happy",
    beaten: ["sit", "happy"],
    rests: [[stay("sit", "wait", 7000)], [stay("bow", "play", 5000), stay("sit", "wait", 3000)]],
    called: stay("bow", "play", 5000),
    acts: [hide, fetch, stroll],
  },
  carpincho: {
    calm: "gaze",
    walking: "gaze",
    speed: 0.5,
    found: "happy",
    beaten: ["sit", "pile"],
    rests: [[stay("sit", "gaze", 8000)], [stay("lie", "sleep", 12_000)]],
    called: stay("sit", "gaze", 6000),
    acts: [hide, nap, stroll],
  },
};

/** The first thing it does, soon after the page opens: a moment in its place. */
export const arrive = (who: Pet): HomeStep[] => [calm(who, 2600)];

/**
 * What it does next, the `turn`-th time (from 0), being `at`. With its place out of sight (the page
 * was scrolled) it stays in the boxes there are.
 */
export function next(
  who: Pet,
  turn: number,
  room: Room,
  at: Place,
  luck: () => number = Math.random,
): HomeStep[] {
  const { acts, rests } = MANNERS[who];
  if (!room.home) return hiddenIn(who, room, at, luck) ?? [calm(who, 4000)];
  for (let i = 0; i < acts.length; i++) {
    const steps = acts[(turn + i) % acts.length](who, room, luck);
    if (steps) return [...steps, ...rests[turn % rests.length]];
  }
  return rests[turn % rests.length];
}

/** The page moved, and it isn't in it any more: it turns up in a box that is. */
export function hiddenIn(
  who: Pet,
  room: Room,
  at: Place,
  luck: () => number = Math.random,
): HomeStep[] | null {
  const was = isEdge(at) ? room.hides.find((e) => e.box === at.box) : undefined;
  const to = other(room.hides, was, luck()) ?? was;
  if (!to) return null;
  const back = room.home ? [getOut(who), walk(who, "home")] : [];
  return [duck(who), turnUp(who, to), peek(who, 7000), ...back];
}

/**
 * Tapped with its eyes over the edge of a box, for the `finds`-th time in a row (from 1): it hides in another one, or gives
 * up and comes home.
 */
export function found(
  who: Pet,
  finds: number,
  room: Room,
  at: Place,
  luck: () => number = Math.random,
): HomeStep[] {
  const { found, beaten } = MANNERS[who];
  const here = isEdge(at) ? room.hides.find((e) => e.box === at.box) : undefined;
  const to = other(room.hides, here, luck());
  const caught = stay("sit", found, 1300, { depth: "out", shakes: true });
  if (finds >= FINDS || !to)
    return [
      caught,
      ...(room.home ? [walk(who, "home")] : []),
      stay(...beaten, 3500),
      calm(who, 4000),
    ];
  return [
    caught,
    duck(who),
    turnUp(who, to),
    peek(who, 7000),
    ...(room.home ? [getOut(who), walk(who, "home"), calm(who, 5000)] : []),
  ];
}

/** Called to a point of the table. `inBox`: it has to get out of one first. */
export function called(who: Pet, to: Point, inBox: boolean): HomeStep[] {
  const ball = who === "dog" ? { ball: to } : {};
  return [
    ...(inBox ? [getOut(who)] : who === "dog" ? [calm(who, 350, ball)] : []),
    walk(who, to, ball),
    MANNERS[who].called,
    walk(who, "home"),
    calm(who, 5000),
  ];
}

/** Tapped anywhere but in a box, `now`, for the `taps`-th time (from 0). Null: nothing changes. */
export function petted(who: Pet, now: HomeStep, rest: HomeStep[], taps: number): HomeStep[] | null {
  const steps = answers(who, now, taps);
  // Then it goes on, without the match or the ball it was with.
  return steps && [...steps, ...rest.filter((s) => s.match === undefined && !s.ball)];
}
function answers(who: Pet, now: HomeStep, taps: number): Stay[] | null {
  const { calm, found } = MANNERS[who];
  const last = stay("sit", calm, 2500) as Stay;
  const one = (pose: Pose, mood: Mood, ms: number) => [stay(pose, mood, ms) as Stay, last];
  if (who === "carpincho") {
    // An orange more each time, and then all down.
    if (now.mood === "tumble") return null;
    if (now.mood === "happy") return one("sit", "pile", 4000);
    if (now.mood === "pile") return one("sit", "tumble", 1100);
    return one("sit", "happy", 4000);
  }
  if (who === "dog") return now.mood === found ? null : one("sit", "happy", 3000);
  if (now.mood !== "gaze" && now.mood !== "sleep") return null;
  // One eye; the light goes, and her eyes don't; her teeth.
  if (taps % 3 === 0) return one("lie", "peek", 2400);
  return taps % 3 === 1 ? one("sit", "shadow", 4600) : one("sit", "fangs", 2400);
}

/* ---------- Where there is room ---------- */

/** Where along a box's edge its eyes can be. */
const ALONG = [0.72, 0.5, 0.28];

const covered = (at: Box, taken: readonly Box[]): number =>
  taken.reduce(
    (sum, b) =>
      sum +
      Math.max(0, Math.min(at.right, b.right) - Math.max(at.left, b.left)) *
        Math.max(0, Math.min(at.bottom, b.bottom) - Math.max(at.top, b.top)),
    0,
  );
/** What it takes up standing at a point, `wide` and `tall` in px. */
const body = ({ x, y }: Point, wide: number, tall: number): Box => ({
  left: x - wide / 2,
  right: x + wide / 2,
  top: y - tall,
  // A turned box's corner is a little over its edge.
  bottom: y - 6,
});

/** The place along a box's edge where it covers the least of what is `taken` over it. */
export function hideOn(id: string, cover: Box, taken: readonly Box[], size: number): Edge {
  const at = (along: number) =>
    covered(
      body(
        { x: cover.left + (cover.right - cover.left) * along, y: cover.top },
        size * 0.4,
        size * 0.3,
      ),
      taken,
    );
  const along = ALONG.reduce((best, a) => (at(a) < at(best) ? a : best));
  return { box: id, along };
}
/** Where it sits on a box: past the middle, since lying down it has its body behind. */
const TOP = 0.64;
/** Its top, if there is room to sit and to lie on it without covering anything. */
export function topOf(id: string, cover: Box, taken: readonly Box[], size: number): Edge | null {
  const at = { x: cover.left + (cover.right - cover.left) * TOP, y: cover.top };
  const sitting = body(at, size * 0.36, size * 0.62);
  const lying = body({ x: at.x - size * 0.15, y: at.y }, size * 0.75, size * 0.3);
  return covered(sitting, taken) + covered(lying, taken) ? null : { box: id, along: TOP };
}
/** The points beside its place, on its same line, where it would cover nothing. */
export function walkFrom(
  home: Point,
  limits: { left: number; right: number },
  taken: readonly Box[],
  size: number,
): Point[] {
  const half = size * 0.4;
  const points: Point[] = [];
  for (let x = limits.left + half; x <= limits.right - half; x += size / 4)
    if (
      Math.abs(x - home.x) > size * 0.3 &&
      !covered(body({ x, y: home.y }, half * 2, size * 0.55), taken)
    )
      points.push({ x, y: home.y });
  return points;
}
