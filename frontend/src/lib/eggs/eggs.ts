/**
 * The floor's surprises: every 10 to 15 points, both sides' added up, something small happens on
 * the floor beside truco's table on a big screen (docs/table-design.md, Scenery). Which one and
 * when comes from the game's id, so everyone at the table sees the same, and a reload changes
 * nothing. Pure: FloorShow.svelte plays them.
 */
import { Rng } from "@juegos/lab/rng";

/** Those who cross the floor, under the table and out at the other side. */
export const WALKERS = ["carpincho", "tero"] as const;
export type Walker = (typeof WALKERS)[number];
/** And what happens in one place: a mate, cards falling. */
export const EGGS = [...WALKERS, "mate", "cartas"] as const;
export type Egg = (typeof EGGS)[number];

/** The windows whose floor has room for any of this: a computer's. The mascots' too (lib/mascots). */
export const BIG_SCREEN = "(min-width: 1200px) and (min-height: 600px)";

export const GAP_MIN = 10;
export const GAP_MAX = 15;

export interface Mark {
  /** The two scores together, once they get here. */
  at: number;
  egg: Egg;
}

function seedOf(id: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/** A game's surprises: all of them before any comes back. */
export function eggMarks(gameId: string, target: number): Mark[] {
  const rng = new Rng(seedOf(gameId));
  const marks: Mark[] = [];
  let bag: Egg[] = [];
  // The last point ends the partido, whose summary covers the table.
  for (let at = 0; ;) {
    at += GAP_MIN + rng.int(GAP_MAX - GAP_MIN + 1);
    if (at >= 2 * target - 1) return marks;
    if (!bag.length) bag = [...EGGS];
    marks.push({ at, egg: bag.splice(rng.int(bag.length), 1)[0] });
  }
}

/** The surprise reached by going from `before` points to `after`, if any (the last one). */
export function eggBetween(marks: Mark[], before: number, after: number): Egg | null {
  return marks.findLast((m) => before < m.at && m.at <= after)?.egg ?? null;
}

/** How each one walks: in its own widths per second at the normal pace, and its stop, in ms. */
export const GAITS: Record<Walker, { speed: number; stop: number }> = {
  carpincho: { speed: 0.5, stop: 1800 },
  tero: { speed: 1.1, stop: 2600 },
};

/** Under the table nobody sees them: they go this much faster. */
const HIDDEN = 3;
/** How long one stays under the table before it comes back out, in ms. */
const UNDER_MS = 900;

export interface Walk {
  /** Where its left edge is, and when (ms); `back`: it is facing left. */
  points: { at: number; x: number; back: boolean }[];
  /** While it is stopped, or null. */
  stop: { from: number; to: number } | null;
  ms: number;
}

/**
 * A walk across a floor `width` wide with the table from `left` to `right`, for someone `size`
 * wide: in from the left, a stop in the middle of the floor there when it fits, under the table,
 * and out at the right. Where a full table leaves too little floor at the right to be seen, it
 * turns round under the table and goes back the way it came.
 */
export function walkAcross(
  floor: { width: number; left: number; right: number },
  size: number,
  gait: { speed: number; stop: number },
  pace = 1,
): Walk {
  const perMs = (size * gait.speed) / 1000 / pace;
  let at = 0;
  let x = -1.4 * size;
  let back = false;
  const points = [{ at, x, back }];
  const go = (to: number, faster = 1) => {
    if (back ? to >= x : to <= x) return;
    at += Math.abs(to - x) / (perMs * faster);
    x = to;
    points.push({ at, x, back });
  };
  let stop: Walk["stop"] = null;
  if (gait.stop && floor.left >= size) {
    go((floor.left - size) / 2);
    stop = { from: at, to: at + gait.stop * pace };
    at = stop.to;
    points.push({ at, x, back });
  }
  go(floor.left);
  if (floor.width - floor.right < 0.6 * size) {
    at += UNDER_MS * pace;
    points.push({ at, x, back });
    back = true;
    points.push({ at, x, back });
    go(-1.4 * size);
    return { points, stop, ms: at };
  }
  go(floor.right - size, HIDDEN);
  go(floor.width + 0.3 * size);
  return { points, stop, ms: at };
}
