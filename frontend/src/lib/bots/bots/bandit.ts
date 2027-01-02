/**
 * Bandits over rule bots: a few rule bots (`arms`) take turns at a match, one per hand, and
 * what each hand brings decides who plays the next. The aim is to hedge, not to be the best at
 * anything: each arm beats rivals the others lose to, and the bandit moves towards whichever is
 * working, so no single rival has the answer to all of it.
 *
 * - `rule: "thompson"` (the default): a normal belief about each arm's gain per hand; the arm
 *   whose draw from it is best plays. `strength` is how many hands the prior counts for and
 *   `noise` how much it explores.
 * - `rule: "exp3"`: exponential weights on importance-weighted gains (Exp3), with implicit
 *   exploration (`gamma`) and fixed share: `share` gives some weight back to the prior every
 *   hand, so an arm that was bad early can return. It assumes nothing about the rival, which
 *   may adapt to it.
 * - `rule: "fixed"`: always the prior: what mixing alone is worth, without learning.
 *
 * A hand is worth what it moved the chance of the match (`standingChance`), not its points: a
 * falta envido lost is the match. Two things make a match's fifteen or so hands go further:
 * - Shared credit: every arm sees the whole hand with its own dice, thrown when the hand
 *   starts. One that would have made every move that was made earns the result too, whoever
 *   was playing, since it would have got the same.
 * - `luck`: what the cards were worth (the win-chance tables, on the first look at the hand) is
 *   taken off, so an arm isn't blamed for a bad hand.
 *
 * The points of a hand come from the scores the next one starts with, so a bandit needs only
 * what its seat sees. A hand that ended before it moved teaches nothing.
 */

import { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";
import { envidoChance, trucoChance } from "./odds.ts";

export type BanditSettings = {
  rule: "thompson" | "exp3" | "fixed";
  strength: number;
  noise: number;
  eta: number;
  gamma: number;
  share: number;
  /** A hand's gain beyond this counts as this much, in points at 0-0. */
  clip: number;
  /** How much of the cards' worth is taken off a hand's gain, 0 to 1. */
  luck: number;
};

export const BANDIT_DEFAULTS: BanditSettings = {
  rule: "thompson",
  strength: 2,
  noise: 0.2,
  eta: 0.3,
  gamma: 0.05,
  share: 0.02,
  clip: 8,
  luck: 1,
};

/** Points per hand for a sure truco or envido over an even one: a linear fit over 87,709 hands
 * between ten rule bots. */
const TRUCO_WORTH = 2.4;
const ENVIDO_WORTH = 2;

/** What the cards are worth in points, 0 for an even hand. */
function handWorth(obs: Observation): number {
  const { d, seat } = obs;
  const envido = d.envidoDone ? 0 : envidoChance(d, seat, obs.myTally()) - 0.5;
  return TRUCO_WORTH * (trucoChance(d, seat) - 0.5) + ENVIDO_WORTH * envido;
}

/** The chance of the match at a score, between equals: a random walk to the target, fitted to
 * matches between eight rule bots. */
export function standingChance(mine: number, theirs: number, target: number): number {
  if (mine >= target || theirs >= target) return mine >= target ? 1 : 0;
  return 1 / (1 + Math.exp((-1.1 * (mine - theirs)) / Math.sqrt(2 * target - mine - theirs)));
}
/** One point at 0-0 moves that chance by this much. */
const POINT = 0.0355;

/** Who plays, by what each arm has brought so far. */
export class Beliefs {
  /** Exp3 and fixed: each arm's chance of playing. */
  readonly weights: Float64Array;
  /** Thompson: the hands each arm has seen and what they brought. */
  readonly count: Float64Array;
  readonly sum: Float64Array;
  private readonly prior: Float64Array;
  private readonly s: BanditSettings;

  constructor(prior: Float64Array, s: BanditSettings) {
    this.prior = prior;
    this.s = s;
    this.weights = prior.slice();
    this.count = new Float64Array(prior.length);
    this.sum = new Float64Array(prior.length);
    this.reset();
  }

  reset(): void {
    this.weights.set(this.prior);
    this.count.fill(this.s.strength);
    // A prior weight e times another's starts one point per hand ahead of it.
    const mean = this.prior.reduce((a, p) => a + Math.log(p), 0) / this.prior.length;
    for (let i = 0; i < this.sum.length; i++) {
      this.sum[i] = this.s.strength * (Math.log(this.prior[i]) - mean);
    }
  }

  /** The arms that `agrees` marks brought `gain`. */
  learn(gain: number, agrees: Uint8Array): void {
    const { rule, clip, eta, gamma, share } = this.s;
    if (rule === "fixed") return;
    const g = Math.max(-clip, Math.min(clip, gain));
    const w = this.weights;
    if (rule === "thompson") {
      for (let i = 0; i < w.length; i++) {
        if (!agrees[i]) continue;
        this.count[i]++;
        this.sum[i] += g;
      }
      return;
    }
    let seen = gamma;
    for (let i = 0; i < w.length; i++) if (agrees[i]) seen += w[i];
    let total = 0;
    for (let i = 0; i < w.length; i++) {
      if (agrees[i]) w[i] *= Math.exp((eta * g) / seen);
      total += w[i];
    }
    for (let i = 0; i < w.length; i++) w[i] = (1 - share) * (w[i] / total) + share * this.prior[i];
  }

  choose(rng: Rng): number {
    const n = this.weights.length;
    if (this.s.rule === "thompson") {
      let best = 0;
      let top = -Infinity;
      for (let i = 0; i < n; i++) {
        const z = Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next());
        const draw = this.sum[i] / this.count[i] + (z * this.s.noise) / Math.sqrt(this.count[i]);
        if (draw > top) {
          top = draw;
          best = i;
        }
      }
      return best;
    }
    let x = rng.next();
    for (let i = 0; i < n; i++) if ((x -= this.weights[i]) < 0) return i;
    return n - 1;
  }
}

export class BanditBot implements Bot {
  readonly name = "bandit";
  readonly s: BanditSettings;
  readonly names: string[];
  readonly beliefs: Beliefs;
  /** The arm playing this hand. */
  playing = 0;
  /** The arms that would have made every move made in this hand. */
  readonly agrees: Uint8Array;
  private readonly arms: Bot[];
  private readonly dice: Rng[];
  private readonly moves: number[];
  /** The chance of the match this hand started with, given my cards. */
  private before = 0;
  private handId = -1;
  private key = -1;

  constructor(params: Params = {}) {
    const { arms, prior, ...rest } = params;
    this.s = { ...BANDIT_DEFAULTS, ...(rest as Partial<BanditSettings>) };
    const specs = JSON.parse(String(arms ?? '[{"family":"random"}]')) as BotSpec[];
    const w = prior ? String(prior).split(",").map(Number) : specs.map(() => 1);
    if (w.length !== specs.length || !w.every((x) => x > 0)) {
      throw new Error("bandit: the prior needs a weight above 0 for each arm");
    }
    const total = w.reduce((a, x) => a + x, 0);
    this.names = specs.map((s) => s.name ?? s.family);
    this.arms = specs.map(build);
    this.beliefs = new Beliefs(
      Float64Array.from(w, (x) => x / total),
      this.s,
    );
    this.agrees = new Uint8Array(specs.length);
    this.dice = specs.map(() => new Rng(0));
    this.moves = specs.map(() => -1);
  }

  reset(): void {
    this.beliefs.reset();
    for (const a of this.arms) a.reset?.();
    this.key = -1;
    this.handId = -1;
  }

  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    const key = (d.scores[0] * 64 + d.scores[1]) * 2 + d.opener;
    if (key !== this.key) this.start(obs, key, rng);
    // Every arm sees every move, so one with a memory keeps it.
    for (let i = 0; i < this.arms.length; i++) {
      this.moves[i] = this.arms[i].act(obs, this.dice[i]);
    }
    const mine = this.moves[this.playing];
    for (let i = 0; i < this.arms.length; i++) if (this.moves[i] !== mine) this.agrees[i] = 0;
    return mine;
  }

  /** A new hand: learn from the last one, choose who plays this one. */
  private start(obs: Observation, key: number, rng: Rng): void {
    const d = obs.d;
    const mine = d.scores[obs.seat];
    const theirs = d.scores[obs.rival];
    // The deal alternates: the same hand twice in a row means one went by without me.
    if (this.key >= 0 && d.opener !== this.handId) {
      const gain = (standingChance(mine, theirs, d.target) - this.before) / POINT;
      this.beliefs.learn(gain, this.agrees);
    }
    this.key = key;
    this.handId = d.opener;
    const worth = Math.min(this.s.luck * handWorth(obs), d.target - 1 - mine);
    this.before = standingChance(mine + worth, theirs, d.target);
    this.agrees.fill(1);
    for (const r of this.dice) r.seed(rng.u32());
    this.playing = this.beliefs.choose(rng);
  }
}

register("bandit", (params) => new BanditBot(params));
