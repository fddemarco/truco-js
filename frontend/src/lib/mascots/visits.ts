/**
 * The mascots' visits: Nocturna, the black cat, by night, and Pochoclo, the small white dog, by
 * day. Pure: what each does when it comes, and how it takes a tap. Visit (visit.svelte.ts) plays
 * the steps, and MascotFloor.svelte walks them over the floor beside a table.
 */
export type Mascot = "cat" | "dog";
/** Who can live on the home screen: the two of them, and the ones the shop sells. */
export type Pet = Mascot | "carpincho";
export const mascotOf = (night: boolean): Mascot => (night ? "cat" : "dog");

export type Pose = "lie" | "sit" | "walk" | "bow";
export type Mood =
  // hers
  | "walk"
  | "setdown"
  | "gaze"
  | "eat"
  | "sleep"
  | "peek"
  | "shadow"
  | "fangs"
  | "glare"
  // his
  | "play"
  | "rope"
  | "wait"
  | "happy"
  | "sad";

/** What they bring, and leave on the floor. */
export type Thing = "box" | "ball" | "rope" | "corn" | "bone";

interface Look {
  pose: Pose;
  mood: Mood;
  /** The game's matchbox is in her mouth. */
  box?: boolean;
  /** Left on the floor as this starts. */
  leaves?: Thing;
}
/** Stays where it is, for `ms` at the normal pace. */
export interface Stay extends Look {
  ms: number;
}
/** Walks until its left edge is at `to`, at `speed` a second: both in its own widths. */
export interface Walk extends Look {
  pose: "walk";
  to: number;
  speed: number;
}
export type Step = Stay | Walk;
export const walks = (step: Step): step is Walk => "to" in step;

/** Out of sight, past the window's edge, and where each one stops: under the scoreboard. */
export const OUT = -1.2;
const SPOT: Record<Mascot, number> = { cat: 0.35, dog: 0.15 };

/** What a mood has in its hands: on the floor again when it is over. */
export const HELD: Partial<Record<Mood, Thing>> = {
  play: "ball",
  rope: "rope",
  eat: "bone",
  glare: "bone",
};

const stay = (pose: Pose, mood: Mood, ms: number, more: Partial<Look> = {}): Stay => ({
  pose,
  mood,
  ms,
  ...more,
});
const walk = (mood: Mood, to: number, speed: number, more: Partial<Look> = {}): Walk => ({
  ...more,
  pose: "walk",
  mood,
  to,
  speed,
});

/** She brings the game's box, unless it is already there, and leaves when she decides to. */
export const catVisit = (boxHere: boolean): Step[] => [
  walk("walk", SPOT.cat, 0.41, { box: !boxHere }),
  ...(boxHere ? [] : [stay("walk", "setdown", 650, { box: true })]),
  stay("sit", "gaze", 8000, { leaves: "box" }),
  stay("lie", "eat", 6000),
  stay("lie", "sleep", 15_000),
  stay("sit", "gaze", 2000),
  walk("walk", OUT, 0.41),
];

/** He plays with a toy, waits for you, and goes away sad if you never came. */
export const dogVisit = (toy: "play" | "rope"): Step[] => [
  walk("wait", SPOT.dog, 0.76),
  stay("bow", toy, 6000),
  stay("sit", "wait", 14_000),
  stay("sit", "sad", 2600),
  walk("sad", OUT, 0.3),
];

/** At home she has nowhere to go: this, over and over. */
export const catAtHome: Step[] = [stay("sit", "gaze", 12_000), stay("lie", "sleep", 20_000)];

/** The same for everyone who can live there. */
export const AT_HOME: Record<Pet, Step[]> = {
  cat: catAtHome,
  dog: [stay("sit", "wait", 16_000), stay("bow", "play", 6000), stay("sit", "wait", 9000)],
  carpincho: [stay("sit", "gaze", 14_000), stay("lie", "sleep", 20_000)],
};

/** Another time of day, another mascot: this one goes, from whatever it was doing. */
export const hurried = (who: Pet, now: Step): Step[] => [
  walk(who === "cat" ? "walk" : "wait", OUT, 0.95, { box: now.box }),
];

/**
 * What it does from now on when tapped for the `taps`-th time (from 0) in the middle of `now`,
 * with `rest` still to come; null when a tap changes nothing.
 */
export function tapped(who: Pet, now: Step, rest: Step[], taps: number): Step[] | null {
  if (who === "dog") {
    if (now.mood === "happy") return null;
    return [stay("sit", "happy", 3000), walk("happy", OUT, 0.95, { leaves: "corn" })];
  }
  if (now.mood === "eat") return [stay("lie", "glare", 2600), stay("lie", "eat", 3500), ...rest];
  if (now.mood !== "gaze" && now.mood !== "sleep") return null;
  const calm = stay("sit", "gaze", 3500);
  switch (taps % 3) {
    case 0: // one eye
      return [
        stay("lie", "peek", 2400),
        now.mood === "gaze" ? calm : stay("lie", "sleep", 3500),
        ...rest,
      ];
    case 1: // the light goes, her eyes don't
      return [stay("sit", "gaze", 400), stay("sit", "shadow", 4600), calm, ...rest];
    default:
      return [stay("sit", "fangs", 2400), calm, ...rest];
  }
}

/** The same at home, where nobody leaves. */
export function tappedAtHome(who: Pet, now: Step, rest: Step[], taps: number): Step[] | null {
  if (who === "cat") return tapped(who, now, rest, taps); // she never leaves for it
  return now.mood === "happy" ? null : [stay("sit", "happy", 3000), ...AT_HOME[who]];
}

/* ---------- When, and where ---------- */

/** The windows whose floor has room for them: a computer's. */
export const BIG_SCREEN = "(min-width: 1200px) and (min-height: 600px)";

/** The first visit, soon enough for every game to have one: this long after the table opens. */
export const FIRST_MS = [12_000, 30_000] as const;
/** And from one visit to the next. */
export const AGAIN_MS = [240_000, 420_000] as const;
export const between = ([min, max]: readonly [number, number], luck = Math.random()): number =>
  min + (max - min) * luck;

/** Where each thing lies: its middle from the window's edge and under the feet, in widths. */
export const PLACES: Record<Thing, { x: number; y: number }> = {
  box: { x: 1.17, y: -0.02 },
  bone: { x: 0.92, y: 0.15 },
  ball: { x: 0.98, y: -0.04 },
  rope: { x: 0.68, y: 0.19 },
  corn: { x: 0.28, y: 0.13 },
};
/** The box's right edge: nothing of theirs is nearer to the table. */
const REACH = 1.31;
/** How far over their feet their heads get, and how far under them their things lie. */
const TALL = 0.62;
const DEEP = 0.24;
/** Smaller than this nobody would see who it is: with less room, something is in front of them. */
const MIN_WIDTH = 96;
/** As far into the window as they go: a little past where truco's scoreboard ends. */
const FAR = 0.22;
/** The air between them and anything else, in px. */
const AIR = 6;

/** A part of the screen, in px from its top left corner. */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Lane {
  /** How wide a mascot is. */
  width: number;
  /** Where its feet are, from the window's top. */
  feet: number;
}

/** Whether nothing `taken` is where they walk and leave their things. */
export function isFree(lane: Lane, taken: readonly Box[]): boolean {
  const right = lane.width * REACH + AIR;
  const top = lane.feet - lane.width * TALL - AIR;
  const bottom = lane.feet + lane.width * DEEP;
  return !taken.some((b) => b.left < right && b.right > 0 && b.top < bottom && b.bottom > top);
}

/**
 * The floor they have at the left edge of a window, around what is `taken`: where they are the
 * biggest, and then the lowest. `reach`: they go no further to the right.
 */
export function laneOf(
  screen: { width: number; height: number },
  taken: readonly Box[],
  reach = Infinity,
): Lane {
  const most = Math.min(screen.width * FAR, reach) / REACH;
  // They stand on the window's edge, or on whatever is under them.
  const grounds = [screen.height, ...taken.map((b) => b.top)]
    .filter((y) => y > screen.height / 2 && y <= screen.height)
    .map((y) => y - AIR)
    .sort((a, b) => b - a);
  for (let width = most; width >= MIN_WIDTH; width -= 4)
    for (const ground of grounds) {
      const lane = { width, feet: ground - DEEP * width };
      if (isFree(lane, taken)) return lane;
    }
  return { width: MIN_WIDTH, feet: screen.height - AIR - DEEP * MIN_WIDTH };
}
