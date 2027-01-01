/**
 * The mathematics of the seminar (`./seminar`): what its charts draw and its questions are checked
 * with, as pure functions on top of the rules and odds of `./truco`. What was measured and not
 * worked out is in `./paper`.
 */
import { MALAS_MAX, partidoChance, tantoDistribution } from "./truco";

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

/** The edge that gives about this `chance` of winning the partido from `score` each. */
export function edgeFor(chance: number, score: number): number {
  let best = 0;
  for (const edge of EDGES)
    if (
      Math.abs(partidoChance(score, score, edge) - chance) <
      Math.abs(partidoChance(score, score, best) - chance)
    )
      best = edge;
  return best;
}

/**
 * The chance of winning the envido from which a falta envido sung first is accepted in the malas.
 * It decides the partido (11.9): W₊ = 1 and W₋ = 0, and refusing gives one point (Anexo B), so the
 * bar is the chance of winning the partido after refusing.
 */
export function faltaBreakEven(mine: number, theirs: number, edge = 0): number {
  if (Math.max(mine, theirs) > MALAS_MAX) throw new Error("the falta is the partido only in malas");
  return partidoChance(mine, theirs + 1, edge);
}

// ---- Lecture 3: how many partidos it takes

/** Half the 95% interval of a win rate `p` over `pairs` of partidos with the same cards and the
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

/** Answering a truco at 0–0, in chances of winning the partido: no quiero, quiero, and a retruco
 * that the rival refuses with chance `fold`. `p` is the chance of winning the mano. */
export function answersToTruco(p: number, fold: number): [number, number, number] {
  const played = (points: number) =>
    p * partidoChance(points, 0) + (1 - p) * partidoChance(0, points);
  return [
    partidoChance(0, 1),
    played(2),
    fold * partidoChance(2, 0) + (1 - fold) * played(3), // (12.2)
  ];
}

// ---- Lecture 6: what a seña says

/** The chance that somebody else holds one card that you don't: 3 of the 37 you can't see. */
export const HOLDS_ONE = 3 / 37;

/** After noticing its seña, from somebody who has it and signals it, or hasn't and lies with
 * chance `lies`. How often señas are noticed cancels out. */
export const afterSena = (lies: number, prior = HOLDS_ONE): number =>
  prior / (prior + (1 - prior) * lies);

/** After noticing none, if each is noticed with chance `noticed`. */
export function afterSilence(noticed: number, lies: number, prior = HOLDS_ONE): number {
  const silent = prior * (1 - noticed);
  return silent / (silent + (1 - prior) * (1 - lies * noticed));
}

// ---- Lecture 7: the raise to falta

const TANTOS = [...tantoDistribution()];
const share = (test: (tanto: number) => boolean) =>
  TANTOS.reduce((sum, [t, p]) => sum + (test(t) ? p : 0), 0);

/** The chances of winning the partido of each answer to an envido, in the malas. */
export interface Answers {
  refuse: number;
  accept: number;
  falta: number;
  /** How often the rival refuses the falta. */
  fold: number;
}

/**
 * The rival is mano and sings envido with a tanto of `opens` or more; you have `tanto`, and
 * ties are theirs (11.6). Raised to falta envido, they accept with `calls` or more, for the
 * partido (11.9), or refuse and give the 2 points of the envido (Anexo B). It leaves out the truco
 * and that your cards aren't in their hand.
 */
export function answersToEnvido(
  tanto: number,
  opens: number,
  calls: number,
  score = 0,
  edge = 0,
): Answers {
  if (score + 2 > MALAS_MAX) throw new Error("the falta is the partido only in malas");
  const from = Math.max(opens, calls);
  const sang = share((t) => t >= opens);
  const beats = share((t) => t >= opens && t < tanto) / sang;
  const fold = share((t) => t >= opens && t < from) / sang;
  const wins = share((t) => t >= from && t < tanto) / sang;
  const up = partidoChance(score + 2, score, edge);
  return {
    refuse: partidoChance(score, score + 1, edge),
    accept: beats * up + (1 - beats) * partidoChance(score, score + 2, edge),
    falta: fold * up + wins,
    fold,
  };
}

/** The lowest `calls` from which raising to falta is the best answer, whatever it is above; null
 * if it never is. */
export function faltaPaysFrom(tanto: number, opens: number, score = 0): number | null {
  let from: number | null = null;
  for (let calls = 33; calls >= opens; calls--) {
    const { refuse, accept, falta } = answersToEnvido(tanto, opens, calls, score);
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
