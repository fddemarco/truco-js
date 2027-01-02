/**
 * The mathematics of the seminar (`./seminar`): what its charts draw and its questions are checked
 * with, as pure functions on top of the rules and odds of `./truco`. What was measured and not
 * worked out is in `./paper`.
 */
import { LOWER_HALF_MAX, matchChance, tallyDistribution } from "./truco";

// ---- Lecture 1: what can't be seen

function choose(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/**
 * How many deals fit what you see: your three cards, and the `shown` ones that the `others` have
 * played so far, one each in turn. Each player's hidden cards are chosen from what is left.
 */
export function hiddenDeals(others: number, shown: number): number {
  let left = 40 - 3 - shown;
  let deals = 1;
  for (let i = 0; i < others; i++) {
    const hidden = 3 - Math.floor(shown / others) - (i < shown % others ? 1 : 0);
    deals *= choose(left, hidden);
    left -= hidden;
  }
  return deals;
}

// ---- Lecture 2: the price of a point against somebody in particular

/** The edges asked for, in hundredths: few, as each one is a whole table of scores. */
const EDGES = Array.from({ length: 121 }, (_, i) => (i - 60) / 100);

/** The edge that gives about this `chance` of winning the match from `score` each. */
export function edgeFor(chance: number, score: number): number {
  let best = 0;
  for (const edge of EDGES)
    if (
      Math.abs(matchChance(score, score, edge) - chance) <
      Math.abs(matchChance(score, score, best) - chance)
    )
      best = edge;
  return best;
}

/**
 * The chance of winning the envido from which a falta envido sung first is accepted in the lower half.
 * It decides the match (11.9): W₊ = 1 and W₋ = 0, and refusing gives one point (Annex B), so the
 * bar is the chance of winning the match after refusing.
 */
export function faltaBreakEven(mine: number, theirs: number, edge = 0): number {
  if (Math.max(mine, theirs) > LOWER_HALF_MAX)
    throw new Error("the falta is the match only in the lower half");
  return matchChance(mine, theirs + 1, edge);
}

// ---- Lecture 3: how many matches it takes

/** Half the 95% interval of a win rate `p` over `pairs` of matches with the same cards and the
 * seats swapped, whose results have correlation `rho`: 1.96·√(p(1 − p)(1 + ρ) / 2n). */
export const marginOf = (p: number, pairs: number, rho = 0): number =>
  1.96 * Math.sqrt((p * (1 - p) * (1 + rho)) / (2 * pairs));

/** The pairs from which that interval leaves out 50%. */
export const pairsNeeded = (p: number, rho = 0): number =>
  Math.ceil((1.96 ** 2 * p * (1 - p) * (1 + rho)) / (2 * (p - 0.5) ** 2));

// ---- Lecture 4: learning from every move

/** What each move gains over the average of them all: g(a) = q(a) − mean q. */
export function gains(q: number[]): number[] {
  const mean = q.reduce((sum, v) => sum + v, 0) / q.length;
  return q.map((v) => v - mean);
}

/**
 * One update, solved exactly. Minimising −Σπg/σ − βH(π) + λKL(π‖π_old) gives
 * π(a) ∝ π_old(a)^(λ/(λ+β)) · exp(g(a) / (σ(λ+β))). A network only comes near it.
 */
export function update(old: number[], g: number[], lambda: number, beta = 0.01): number[] {
  const sigma = Math.sqrt(g.reduce((sum, v) => sum + v * v, 0) / g.length) || 1;
  const logs = old.map((p, i) => (lambda * Math.log(p) + g[i] / sigma) / (lambda + beta));
  const top = Math.max(...logs);
  // A floor, so that no move is ever lost to rounding.
  const weights = logs.map((v) => Math.max(1e-12, Math.exp(v - top)));
  const total = weights.reduce((sum, v) => sum + v, 0);
  return weights.map((v) => v / total);
}

/** Answering a truco at 0–0, in chances of winning the match: no quiero, quiero, and a retruco
 * that the rival refuses with chance `fold`. `p` is the chance of winning the hand. */
export function answersToTruco(p: number, fold: number): [number, number, number] {
  const played = (points: number) => p * matchChance(points, 0) + (1 - p) * matchChance(0, points);
  return [
    matchChance(0, 1),
    played(2),
    fold * matchChance(2, 0) + (1 - fold) * played(3), // (12.2)
  ];
}

// ---- Lecture 6: what a signal says

/** The chance that somebody else holds one card that you don't: 3 of the 37 you can't see. */
export const HOLDS_ONE = 3 / 37;

/** After noticing its signal, from somebody who has it and signals it, or hasn't and lies with
 * chance `lies`. How often signals are noticed cancels out. */
export const afterSignal = (lies: number, prior = HOLDS_ONE): number =>
  prior / (prior + (1 - prior) * lies);

/** After noticing none, if each is noticed with chance `noticed`. */
export function afterSilence(noticed: number, lies: number, prior = HOLDS_ONE): number {
  const silent = prior * (1 - noticed);
  return silent / (silent + (1 - prior) * (1 - lies * noticed));
}

// ---- Lecture 7: the raise to falta

const TALLIES = [...tallyDistribution()];
const share = (test: (tally: number) => boolean) =>
  TALLIES.reduce((sum, [t, p]) => sum + (test(t) ? p : 0), 0);

/** The chances of winning the match of each answer to an envido, in the lower half. */
export interface Answers {
  refuse: number;
  accept: number;
  falta: number;
  /** How often the rival refuses the falta. */
  fold: number;
}

/**
 * The rival leads and sings envido with a tally of `opens` or more; you have `tally`, and
 * ties are theirs (11.6). Raised to falta envido, they accept with `calls` or more, for the
 * match (11.9), or refuse and give the 2 points of the envido (Annex B). It leaves out the truco
 * and that your cards aren't in their hand.
 */
export function answersToEnvido(
  tally: number,
  opens: number,
  calls: number,
  score = 0,
  edge = 0,
): Answers {
  if (score + 2 > LOWER_HALF_MAX) throw new Error("the falta is the match only in the lower half");
  const from = Math.max(opens, calls);
  const sang = share((t) => t >= opens);
  const beats = share((t) => t >= opens && t < tally) / sang;
  const fold = share((t) => t >= opens && t < from) / sang;
  const wins = share((t) => t >= from && t < tally) / sang;
  const up = matchChance(score + 2, score, edge);
  return {
    refuse: matchChance(score, score + 1, edge),
    accept: beats * up + (1 - beats) * matchChance(score, score + 2, edge),
    falta: fold * up + wins,
    fold,
  };
}

/** The lowest `calls` from which raising to falta is the best answer, whatever it is above; null
 * if it never is. */
export function faltaPaysFrom(tally: number, opens: number, score = 0): number | null {
  let from: number | null = null;
  for (let calls = 33; calls >= opens; calls--) {
    const { refuse, accept, falta } = answersToEnvido(tally, opens, calls, score);
    if (falta <= Math.max(refuse, accept)) break;
    from = calls;
  }
  return from;
}

// ---- Lecture 8: cycles

/** What each pure choice wins against a mix, from the table of who beats whom. */
export const against = (wins: number[][], mix: number[]): number[] =>
  wins.map((row) => row.reduce((sum, win, j) => sum + win * mix[j], 0));

/**
 * The equilibrium of three that beat each other in a circle: each one's share is how
 * lopsided the match between the other two is.
 */
export function circleMix(wins: number[][]): number[] {
  const over = (i: number, j: number) => Math.abs(wins[i][j] - 0.5);
  const raw = [over(1, 2), over(0, 2), over(0, 1)];
  const total = raw.reduce((sum, v) => sum + v, 0);
  return raw.map((v) => v / total);
}
