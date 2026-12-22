/**
 * The hint (M5.1): not just any pair, but one that keeps the game winnable. It takes each pair
 * that can be taken now and plays the rest of the game to the end many times, quickly, and
 * suggests the pair that cleared the table most often. When every tile left of a face is free,
 * taking them can't cost anything, so that pair is suggested at once.
 */
import type { Rng } from "@juegos/lab/rng";
import { freePairs, isFree, type Pair, type Present, type Shape } from "./board";
import { groupOf, type Face } from "./tiles";

/** The faces as small numbers, one per group, and how many tiles each group has left. */
function groupsOf(faces: readonly Face[], present: Present) {
  const ids = new Map<string, number>();
  const group = new Int16Array(faces.length);
  faces.forEach((f, i) => {
    const g = groupOf(f);
    if (!ids.has(g)) ids.set(g, ids.size);
    group[i] = ids.get(g)!;
  });
  const count = new Uint8Array(ids.size);
  for (let i = 0; i < present.length; i++) if (present[i]) count[group[i]]++;
  return { group, count };
}

/**
 * Plays from here to the end taking pairs at random, except that a group whose tiles are all
 * free goes at once (it can block nothing). Returns how many tiles were left: 0 is a win.
 */
export function playout(
  shape: Shape,
  start: Present,
  group: Int16Array,
  startCount: Uint8Array,
  rng: Rng,
): number {
  const present = start.slice();
  const count = startCount.slice();
  let left = 0;
  for (const p of present) left += p;
  const free: number[][] = Array.from({ length: count.length }, () => []);
  for (let t = 0; t < shape.size; t++) if (isFree(shape, present, t)) free[group[t]].push(t);

  const open = (t: number) => {
    if (isFree(shape, present, t) && !free[group[t]].includes(t)) free[group[t]].push(t);
  };
  // Taking a tile can only free the ones under it and beside it.
  const take = (t: number) => {
    present[t] = 0;
    for (const n of shape.left[t]) open(n);
    for (const n of shape.right[t]) open(n);
    for (const n of under(shape)[t]) open(n);
  };

  while (left > 0) {
    let pick = -1;
    let seen = 0;
    for (let g = 0; g < free.length; g++) {
      const n = free[g].length;
      if (n < 2) continue;
      if (n === count[g]) {
        pick = g;
        break;
      }
      if (rng.int(++seen) === 0) pick = g; // each group with a pair is as likely
    }
    if (pick < 0) return left;
    const list = free[pick];
    const [a] = list.splice(rng.int(list.length), 1);
    const [b] = list.splice(rng.int(list.length), 1);
    count[pick] -= 2;
    left -= 2;
    take(a);
    take(b);
  }
  return 0;
}

const underOf = new WeakMap<Shape, number[][]>();
/** The tiles under each one. */
function under(shape: Shape): number[][] {
  let out = underOf.get(shape);
  if (!out) {
    out = Array.from({ length: shape.size }, () => []);
    shape.above.forEach((tops, t) => tops.forEach((top) => out![top].push(t)));
    underOf.set(shape, out);
  }
  return out;
}

export interface Hint {
  pair: Pair;
  /** The share of the games played on from it that cleared the table. */
  wins: number;
}

/** Games played on from each pair, and in all: a crowded table must answer at once too. */
const GAMES = 60;
const MAX_GAMES = 900;

/** The best pair to take, or null when there is none. */
export function bestPair(
  shape: Shape,
  present: Present,
  faces: readonly Face[],
  rng: Rng,
): Hint | null {
  const pairs = freePairs(shape, present, faces);
  if (!pairs.length) return null;
  const games = Math.max(1, Math.min(GAMES, Math.floor(MAX_GAMES / pairs.length)));
  const { group, count } = groupsOf(faces, present);
  const inGroup = (g: number) => pairs.filter(([a]) => group[a] === g);
  for (const pair of pairs) {
    const g = group[pair[0]];
    // n free tiles make n(n-1)/2 pairs: all of the group's when it has none blocked.
    if (inGroup(g).length === (count[g] * (count[g] - 1)) / 2) return { pair, wins: 1 };
  }
  let best: { pair: Pair; score: number; wins: number } | null = null;
  for (const pair of pairs) {
    const g = group[pair[0]];
    const next = present.slice();
    next[pair[0]] = next[pair[1]] = 0;
    count[g] -= 2;
    let wins = 0;
    let leftover = 0;
    for (let i = 0; i < games; i++) {
      const left = playout(shape, next, group, count, rng);
      if (left === 0) wins++;
      leftover += left;
    }
    count[g] += 2;
    // Wins first; the tiles left over tell apart the pairs that never won.
    const score = wins - leftover / games / 1000;
    if (!best || score > best.score) best = { pair, score, wins: wins / games };
  }
  return best && { pair: best.pair, wins: best.wins };
}
