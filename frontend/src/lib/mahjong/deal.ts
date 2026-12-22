/**
 * Deals that can always be won (M4). A set put down at random often can't be, so a deal is
 * made backwards: the empty layout is taken apart two free tiles at a time, and each two get
 * the faces of a pair. Taking those pairs in that order clears the table.
 *
 * Shuffling the tiles left (M5.2) is the same deal over what is still there.
 */
import type { Rng } from "@juegos/lab/rng";
import { freeTiles, type Pair, type Present, type Shape } from "./board";
import { fullSet, groupOf, type Face } from "./tiles";

export interface Deal {
  /** Each tile's face; "" where there is no tile. */
  faces: Face[];
  /** The order the deal was made in: one way to clear it. */
  solution: Pair[];
}

function shuffle<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Faces two by two, each two a pair, in random order. Every group comes in even numbers. */
export function pairUp(faces: readonly Face[], rng: Rng): [Face, Face][] {
  const groups = new Map<string, Face[]>();
  for (const f of faces) groups.set(groupOf(f), [...(groups.get(groupOf(f)) ?? []), f]);
  const pairs: [Face, Face][] = [];
  for (const group of groups.values()) {
    shuffle(group, rng);
    for (let i = 0; i + 1 < group.length; i += 2) pairs.push([group[i], group[i + 1]]);
  }
  return shuffle(pairs, rng);
}

/** Tries before giving up: only a few tiles left in one stack can't be dealt at all. */
const TRIES = 200;

/** Puts these pairs of faces on the tiles present so they can be cleared, or null. */
export function dealPairs(
  shape: Shape,
  present: Present,
  pairs: readonly (readonly [Face, Face])[],
  rng: Rng,
): Deal | null {
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const left = present.slice();
    const faces: Face[] = Array<Face>(shape.size).fill("");
    const solution: Pair[] = [];
    for (const [a, b] of pairs) {
      const free = freeTiles(shape, left);
      if (free.length < 2) break;
      const i = rng.int(free.length);
      const j = (i + 1 + rng.int(free.length - 1)) % free.length;
      const [s, t] = [free[i], free[j]];
      faces[s] = a;
      faces[t] = b;
      left[s] = left[t] = 0;
      solution.push([s, t]);
    }
    if (solution.length === pairs.length) return { faces, solution };
  }
  return null;
}

/** A new deal of a layout: the whole set, or as many of its pairs as fit (M3.2). */
export function newDeal(shape: Shape, rng: Rng): Deal {
  const pairs = pairUp(fullSet(), rng).slice(0, shape.size / 2);
  const deal = dealPairs(shape, new Uint8Array(shape.size).fill(1), pairs, rng);
  if (!deal) throw new Error("this layout can't be dealt");
  return deal;
}
