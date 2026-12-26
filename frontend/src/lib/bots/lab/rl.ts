/**
 * Self-play RL for the `rl` family (`bots/rl.ts`): advantage actor-critic on whole manos.
 *
 * Each batch plays manos at a random score between the learner (sampling its policy) and a
 * rival drawn from a league: the learner itself, its past snapshots, and the pool bots. The
 * learner's decisions in a mano share the mano's return (its points minus the rival's, scaled);
 * the value head is the baseline. Every iteration ends with a paired eval against the gate
 * bot; a policy that beats the last snapshot becomes a new snapshot and joins the league.
 */

import { build, type Bot, type BotSpec } from "../bots/bot.ts";
import "../bots/index.ts";
import { Observation, observe } from "../bots/obs.ts";
import {
  actionFor,
  features,
  FEATURES,
  macroOf,
  MACROS,
  Memory,
  MEMORY,
  Net,
  RECENT,
} from "../bots/rl.ts";
import { SmartBot } from "../bots/smart.ts";
import { ENVIDO, MAZO, NO_QUIERO } from "../sim/actions.ts";
import { Duel, NOBODY } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";
import { leakKey, situationKey, Visits } from "./situations.ts";

export type RlOptions = {
  hidden: number;
  batch: number; // manos per update
  updates: number; // updates per iteration
  lr: number;
  entropy: number;
  seed: number;
  pool: BotSpec[];
  selfShare: number; // share of manos against the learner itself
  leagueShare: number; // against past snapshots
  /** "points": the mano's points (scaled); "partido": the change in the chance of winning the partido. */
  reward?: "points" | "partido";
  /** Play whole partidos (`batch` partidos per update), the reward being the partido won (+1)
   * or lost (-1); `randomStart` of them start at random scores, the rest at 0-0. */
  partidos?: boolean;
  randomStart?: number;
  /** In whole partidos, credit each mano's decisions with that mano's change in the chance of
   * winning the partido (`W`), plus `credit` times the next mano's credit and so on (a lambda
   * return across manos). 0: only its own mano. 1, like leaving it out: the partido's result,
   * shared by every decision, with all the other manos' luck in it. */
  credit?: number;
  /** Train on random situations instead of partidos: each of the `batch` sessions is this many
   * manos against one rival, and before every mano the score is drawn at random (0-29 each).
   * The rival and what each side has seen of the other carry on from mano to mano, so habits
   * and traps still pay later; the score no longer depends on the manos before. Needs
   * `credit`. */
  situations?: number;
  /** The share of manos (0-1) that start at a random point of the mano, in partidos or random
   * situations: the learner's first moves are random, the rival answers with its own policy (so
   * its cantos still mean what they mean), and the learner takes over at a decision picked by
   * how rarely its situation was trained on (`Visits`). Random moves are not trained on. An
   * extra input marks these manos, so what is learned from their odd histories needn't leak
   * into normal play (arXiv 2605.14379); it is 0 in play and dropped from the saved net. */
  scramble?: number;
  /** Focus on the decisions that change the partido: weight of a second gradient, from
   * replaying this share of decisions (`replayShare`) with every legal move, the same hidden
   * cards and both policies. Each move is worth the chance of the partido (`W`) at the mano's
   * end, so a decision teaches in proportion to what its choice is worth, and the luck of the
   * deal is the same for every move. It sees one mano only: what pays in later manos still
   * comes from `credit`. */
  replay?: number;
  replayShare?: number;
  /** Situations (`leakKey`) whose decisions are always replayed. */
  focus?: Set<string>;
  /** Give the net the rival memory (`Memory` in bots/rl.ts). */
  memory?: boolean;
  /** With `memory`, also what the rival did in the last few manos (`Memory.writeRecent`). */
  recent?: boolean;
  /** Prioritized fictitious self-play: draw pool bots by (1 - my recent win rate)^pfsp, so the
   * learner plays most against whom it loses to; 0 draws them uniformly. */
  pfsp?: number;
  /** Magnet: a KL(policy || averaged policy) penalty of this weight, pulling the policy toward
   * its own moving average (magnetic mirror descent; needs `ema`). */
  magnet?: number;
  /** Keep an exponential moving average of the weights (e.g. 0.99) and play it at eval time. */
  ema?: number;
};

/** Width in points of the score buckets `partidoChances` measures the manos in. */
const BUCKET = 5;

/**
 * P(`spec` wins the partido against `rival` | its score a, the rival's b, who is mano), by
 * dynamic programming over the points a mano gives each, measured in partidos between them from
 * random scores. The rival matters: from 10-10 a much stronger bot wins far more than half, so a
 * fair bet on the whole partido costs it, and equal chances would teach it to take that bet.
 * Without a rival it is self-play, and the table is symmetric. Each seat is its own bot (they
 * remember their rival), and the points are kept per pair of score buckets, since bots bet
 * differently near the end.
 * Indexed [a * 31 + b] * 2 + (`spec` is mano ? 0 : 1); scores at 30 are terminal.
 */
export function partidoChances(
  spec: BotSpec,
  manos: number,
  seed: number,
  rival?: BotSpec,
): Float64Array {
  const rng = new Rng(seed);
  const seats = [build(spec), build(rival ?? spec)];
  const obs = new Observation();
  const add = (to: Counts, key: number) => to.set(key, (to.get(key) ?? 0) + 1);
  // By who is mano (0: spec) and the pair of buckets, how often each pair of points came; and
  // over every score, for a pair never seen.
  const counts: Counts[][] = [0, 1].map(() =>
    Array.from({ length: CELLS * CELLS }, () => new Map()),
  );
  const all: Counts[] = [new Map(), new Map()];
  for (let played = 0, g = 0; played < manos; g++) {
    const p = new Partido(30, g & 1);
    p.score[0] = rng.int(30);
    p.score[1] = rng.int(30);
    for (const bot of seats) bot.reset?.();
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) d.apply(seats[d.toAct].act(observe(d, d.toAct, obs), rng));
      // In self-play every mano counts from both seats.
      for (const me of rival ? [0] : [0, 1]) {
        const key = Math.min(d.points[me], 30) * 31 + Math.min(d.points[1 - me], 30);
        const m = d.mano === me ? 0 : 1;
        add(counts[m][scoreCell(p.score[me], p.score[1 - me])], key);
        add(all[m], key);
      }
      p.close();
      played++;
    }
  }
  return chancesFrom(counts, all);
}

/** The points a mano gave and how often: `points * 31 + the rival's` -> times. */
export type Counts = Map<number, number>;

/** The index of a pair of scores among `chancesFrom`'s buckets. */
export const scoreCell = (a: number, b: number): number =>
  Math.floor(a / BUCKET) * CELLS + Math.floor(b / BUCKET);
export const CELLS = Math.ceil(30 / BUCKET);

/** The table of `partidoChances` from the points seen: by who is mano and the scores' cell,
 * and over every score. */
export function chancesFrom(counts: Counts[][], all: Counts[]): Float64Array {
  const dists = counts.map((byCell, m) =>
    byCell.map((own) => {
      const from = own.size ? own : all[m];
      let n = 0;
      for (const c of from.values()) n += c;
      return [...from].map(([k, c]) => [Math.floor(k / 31), k % 31, c / n]);
    }),
  );
  const W = new Float64Array(31 * 31 * 2);
  for (let sum = 60; sum >= 0; sum--) {
    for (let a = Math.min(30, sum); a >= 0 && sum - a <= 30; a--) {
      const b = sum - a;
      for (let m = 0; m < 2; m++) {
        const i = (a * 31 + b) * 2 + m;
        // Both past 30 in one mano: who got there first isn't recorded; call it even.
        if (a >= 30 && b >= 30) W[i] = 0.5;
        else if (a >= 30) W[i] = 1;
        else if (b >= 30) W[i] = 0;
        else {
          let w = 0;
          for (const [x, y, q] of dists[m][scoreCell(a, b)])
            // Then the mano passes.
            w += q * W[(Math.min(30, a + x) * 31 + Math.min(30, b + y)) * 2 + (1 - m)];
          W[i] = w;
        }
      }
    }
  }
  return W;
}

/** My chance of winning the partido at my score `me`, the rival's `them`, and whether I'm mano. */
function chance(W: Float64Array, me: number, them: number, mano: boolean): number {
  return W[(Math.min(30, me) * 31 + Math.min(30, them)) * 2 + (mano ? 0 : 1)];
}

/** `q`: each legal macro's worth (chance of the partido), when the decision was replayed. */
type Step = { x: Float32Array; mask: Uint8Array; a: number; ret: number; q?: Float32Array };

/** A batch of decisions, and the sums its advantages are normalized with, which add up over
 * several batches (`crew.ts`). */
export type Batch = {
  steps: Step[];
  adv: Float32Array;
  mean: number;
  sum: number;
  squares: number;
};
export type UpdateStats = { mean: number; steps: number; entropy: number; vloss: number };

/** Mean and deviation of the advantages, from their sums. */
export function spread(n: number, sum: number, squares: number): { mean: number; sd: number } {
  const mean = sum / (n || 1);
  return { mean, sd: Math.sqrt(Math.max(0, squares / (n || 1) - mean * mean)) + 1e-6 };
}

/**
 * Sets each decision's return from the manos it was made in: `starts[k]` is the first decision
 * of mano k in `steps`, `before[k]` and `after[k]` my chance of the partido when it was dealt
 * and once it ended. The return stays on the result's scale (2 x chance - 1): the standing
 * before the mano plus its change and `lambda` times the next mano's credit, so the critic
 * keeps its meaning. Over a whole partido lambda 1 gives exactly the result, +1 or -1.
 */
export function creditManos(
  steps: { ret: number }[],
  starts: number[],
  before: number[],
  after: number[],
  lambda: number,
): void {
  let credit = 0;
  let end = steps.length;
  for (let k = starts.length - 1; k >= 0; k--) {
    credit = 2 * (after[k] - before[k]) + lambda * credit;
    for (let i = starts[k]; i < end; i++) steps[i].ret = 2 * before[k] - 1 + credit;
    end = starts[k];
  }
}

export class Trainer {
  readonly o: RlOptions;
  readonly net: Net;
  readonly league: Net[] = [];
  private readonly rng: Rng;
  /** The input that marks scrambled manos, or -1. */
  private readonly flag: number;
  private readonly poolBots: Bot[];
  private readonly cards = new SmartBot({ lead1: "low", lead2: "low" });
  private readonly obs = new Observation();
  private readonly p = new Float32Array(MACROS);
  private readonly m: Float32Array;
  private readonly v: Float32Array;
  /** The last gradient, summed over its decisions. */
  readonly g: Float32Array;
  private t = 0;
  manos = 0;
  /** The chance of the partido (`partidoChances`) against myself, and against each pool bot
   * where it is known (`poolW`); the reward of a mano or a move is read from the rival's. */
  W: Float64Array | null = null;
  poolW: Float64Array[] = [];
  readonly avg: Float32Array;
  /** Results against pool bots since `collect` began: which, and my share (1 won, 0 lost). */
  readonly results: [number, number][] = [];
  /** My recent win rate against each pool bot (partido mode), for `pfsp`. */
  readonly poolWins: Float64Array;
  private readonly anchor: Net;
  /** For `replay`: the mano being replayed, and the rival's last real turn in this one. */
  private readonly branch = new Duel();
  private readonly branchObs = new Observation();
  private readonly rivalView = new Duel();
  private rivalTurn = false;
  /** The situations trained on so far (with `scramble`). */
  readonly visits = new Visits();

  constructor(o: RlOptions, init?: Net) {
    if (o.replay && !o.partidos && !o.situations)
      throw new Error("replay needs partidos or situations");
    this.o = o;
    this.rng = new Rng(o.seed);
    const known = FEATURES + (o.memory ? MEMORY + (o.recent ? RECENT : 0) : 0);
    this.flag = o.scramble ? known : -1;
    const inputs = known + (o.scramble ? 1 : 0);
    if (init && init.inputs < inputs) init = widen(init, inputs);
    this.net = init ?? new Net(o.hidden, undefined, inputs);
    if (!init) {
      for (let i = 0; i < this.net.w.length; i++) this.net.w[i] = (this.rng.next() - 0.5) * 0.2;
      // Start the policy head flat.
      const [, , w2, , wv] = this.net.offsets;
      for (let i = w2; i < wv; i++) this.net.w[i] *= 0.1;
    }
    this.poolBots = o.pool.map((s) => build(s));
    const n = this.net.w.length;
    this.m = new Float32Array(n);
    this.v = new Float32Array(n);
    this.g = new Float32Array(n);
    this.avg = Float32Array.from(this.net.w);
    this.poolWins = new Float64Array(this.poolBots.length).fill(0.5);
    this.anchor = new Net(this.net.hidden, undefined, this.net.inputs);
  }

  /** Samples a macro from `net` for the seat to act; returns the engine action. */
  private sample(net: Net, x: Float32Array, mask: Uint8Array): number {
    net.forward(x, mask, this.p);
    let u = this.rng.next();
    for (let a = 0; a < MACROS; a++) {
      if (!mask[a]) continue;
      u -= this.p[a];
      if (u <= 0) return a;
    }
    for (let a = MACROS - 1; a >= 0; a--) if (mask[a]) return a;
    return 0;
  }

  /** Plays one batch of manos and returns the learner's steps and mean return. */
  private play(): { steps: Step[]; mean: number } {
    const steps: Step[] = [];
    const p = new Partido(30, 0);
    let total = 0;
    for (let i = 0; i < this.o.batch; i++) {
      const me = i & 1;
      p.dealer = this.rng.int(2);
      p.score[0] = this.rng.int(30);
      p.score[1] = this.rng.int(30);
      const u = this.rng.next();
      let rival: Net | Bot;
      if (u < this.o.selfShare) rival = this.net;
      else if (u < this.o.selfShare + this.o.leagueShare && this.league.length)
        rival = this.league[this.rng.int(this.league.length)];
      else rival = this.poolBots[this.rng.int(this.poolBots.length)];
      const d = p.deal(this.rng);
      const mine: Step[] = [];
      while (!d.finished) {
        const seat = d.toAct;
        const obs = observe(d, seat, this.obs);
        if (seat === me || rival instanceof Net) {
          const net = seat === me ? this.net : (rival as Net);
          const x = new Float32Array(FEATURES);
          const mask = new Uint8Array(MACROS);
          features(obs, x, mask);
          const a = this.sample(net, x, mask);
          let legalCount = 0;
          for (let k = 0; k < MACROS; k++) legalCount += mask[k];
          if (seat === me && legalCount > 1) mine.push({ x, mask, a, ret: 0 });
          d.apply(actionFor(obs, a, this.cards));
        } else d.apply((rival as Bot).act(obs, this.rng));
      }
      // Points won minus lost, capped at what the partido can still use, scaled; or the change
      // in my chance of winning the partido (the next mano is the other seat's).
      const iMano = d.mano === me;
      const ret = this.W
        ? 4 *
          (chance(this.W, p.score[me] + d.points[me], p.score[1 - me] + d.points[1 - me], !iMano) -
            chance(this.W, p.score[me], p.score[1 - me], iMano))
        : (Math.min(d.points[me], 30 - p.score[me]) -
            Math.min(d.points[1 - me], 30 - p.score[1 - me])) /
          4;
      total += ret;
      for (const s of mine) {
        s.ret = ret;
        steps.push(s);
      }
    }
    this.manos += this.o.batch;
    return { steps, mean: total / this.o.batch };
  }

  /** Fixed draw weights for the pool bots (e.g. a Nash mixture), used when pfsp is off. */
  poolWeights: number[] | null = null;

  private drawPool(): number {
    const k = this.o.pfsp ?? 0;
    if (!k && this.poolWeights) {
      let u = this.rng.next() * this.poolWeights.reduce((a, b) => a + b, 0);
      for (let i = 0; i < this.poolWeights.length; i++) {
        u -= this.poolWeights[i];
        if (u <= 0) return i;
      }
      return this.poolWeights.length - 1;
    }
    if (!k) return this.rng.int(this.poolBots.length);
    let sum = 0;
    for (const w of this.poolWins) sum += (1 - w) ** k + 1e-3;
    let u = this.rng.next() * sum;
    for (let i = 0; i < this.poolWins.length; i++) {
      u -= (1 - this.poolWins[i]) ** k + 1e-3;
      if (u <= 0) return i;
    }
    return this.poolWins.length - 1;
  }

  /** The rival of the next partido or session: myself, a past snapshot or a pool bot
   * (`poolIndex`, else -1). */
  private drawRival(): { rival: Net | Bot; poolIndex: number } {
    const u = this.rng.next();
    if (u < this.o.selfShare) return { rival: this.net, poolIndex: -1 };
    if (u < this.o.selfShare + this.o.leagueShare && this.league.length)
      return { rival: this.league[this.rng.int(this.league.length)], poolIndex: -1 };
    const poolIndex = this.drawPool();
    const rival = this.poolBots[poolIndex];
    rival.reset?.();
    return { rival, poolIndex };
  }

  /** A random move that doesn't end the mano: half the time a card, if one can be played, else
   * any canto or answer but going to the mazo and refusing a truco. */
  private randomMove(obs: Observation): number {
    const legal = Array.from(obs.legal.subarray(0, obs.nLegal));
    const envido = obs.d.envidoPending !== NOBODY;
    const cards = legal.filter((a) => a < ENVIDO);
    const said = legal.filter((a) => a >= ENVIDO && a !== MAZO && (a !== NO_QUIERO || envido));
    const from = cards.length && (!said.length || this.rng.next() < 0.5) ? cards : said;
    return from[this.rng.int(from.length)];
  }

  /** Whether the next mano starts at a random point. */
  private scrambles(): boolean {
    return this.o.scramble ? this.rng.next() < this.o.scramble : false;
  }

  /** What each legal macro is worth to `me` at the decision in `obs`: play it on the real cards,
   * then the mano out, me by the net's best move and the rival by its own policy. */
  private replays(
    d: Duel,
    me: number,
    rival: Net | Bot,
    mem: Memory[],
    obs: Observation,
    W: Float64Array,
  ): Float32Array {
    const out = new Float32Array(MACROS);
    const x = new Float32Array(this.net.inputs);
    const mask = new Uint8Array(MACROS);
    const legal = new Uint8Array(MACROS);
    for (let i = 0; i < obs.nLegal; i++) legal[macroOf(obs.legal[i])] = 1;
    for (let first = 0; first < MACROS; first++) {
      if (!legal[first]) continue;
      const e = this.branch.copyFrom(d);
      e.apply(actionFor(obs, first, this.cards));
      while (!e.finished) {
        const seat = e.toAct;
        const o = observe(e, seat, this.branchObs);
        if (seat !== me && !(rival instanceof Net)) {
          e.apply(rival.act(o, this.rng));
          continue;
        }
        const net = seat === me ? this.net : (rival as Net);
        x.fill(0);
        features(o, x, mask);
        this.remember(mem[seat], o, x, net);
        let a = this.sample(net, x, mask);
        if (seat === me) for (let k = 0; k < MACROS; k++) if (this.p[k] > this.p[a]) a = k;
        e.apply(actionFor(o, a, this.cards));
      }
      const mine = d.scores[me] + e.points[me];
      const theirs = d.scores[1 - me] + e.points[1 - me];
      out[first] = chance(W, mine, theirs, d.mano !== me);
    }
    // The memories last saw a replay: show them the real mano again.
    mem[me].see(obs);
    if (this.rivalTurn) {
      const o = observe(this.rivalView, 1 - me, this.branchObs);
      if (rival instanceof Net) mem[1 - me].see(o);
      else rival.act(o, this.rng);
    }
    return out;
  }

  /** Shows a memory the observation and writes its inputs, if the net reads them. */
  private remember(mem: Memory, obs: Observation, x: Float32Array, net: Net): void {
    if (net.inputs <= FEATURES) return;
    mem.see(obs);
    mem.write(x, FEATURES);
    if (this.o.recent) mem.writeRecent(x, FEATURES + MEMORY);
  }

  /** Plays a dealt mano out, the learner at seat `me`; its decisions go to `mine`. With
   * `scramble` its first moves are random, until it takes over (see `RlOptions.scramble`). */
  private playMano(
    d: Duel,
    me: number,
    rival: Net | Bot,
    mem: Memory[],
    mine: Step[],
    W: Float64Array | null,
    scramble = false,
  ): void {
    const scrambled = scramble;
    const replayShare = this.o.replay ? (this.o.replayShare ?? 0.5) : 0;
    this.rivalTurn = false;
    while (!d.finished) {
      const seat = d.toAct;
      if (replayShare && seat !== me) {
        this.rivalView.copyFrom(d);
        this.rivalTurn = true;
      }
      const obs = observe(d, seat, this.obs);
      if (seat === me || rival instanceof Net) {
        const net = seat === me ? this.net : (rival as Net);
        const x = new Float32Array(this.net.inputs);
        const mask = new Uint8Array(MACROS);
        features(obs, x, mask);
        this.remember(mem[seat], obs, x, net);
        if (scrambled && seat === me) x[this.flag] = 1;
        let legalCount = 0;
        for (let k = 0; k < MACROS; k++) legalCount += mask[k];
        const choice = seat === me && legalCount > 1;
        const key = choice && this.flag >= 0 ? situationKey(d, me, obs.myTanto()) : 0;
        if (scramble && choice && this.rng.next() < this.visits.startChance(key)) scramble = false;
        if (scramble && seat === me) {
          d.apply(this.randomMove(obs));
          continue;
        }
        const a = this.sample(net, x, mask);
        const action = actionFor(obs, a, this.cards);
        const step: Step = { x, mask, a, ret: 0 };
        if (choice) mine.push(step);
        if (
          choice &&
          replayShare &&
          (this.rng.next() < replayShare || this.o.focus?.has(leakKey(d, me, obs)))
        )
          step.q = this.replays(d, me, rival, mem, obs, W!);
        if (choice && this.flag >= 0) this.visits.add(key);
        d.apply(action);
      } else d.apply(rival.act(obs, this.rng));
    }
    this.manos++;
  }

  won(poolIndex: number, share: number): void {
    if (poolIndex < 0) return;
    this.results.push([poolIndex, share]);
    const w = 0.98 * this.poolWins[poolIndex] + 0.02 * share;
    this.poolWins[poolIndex] = Math.min(1, Math.max(0, w));
  }

  /** Plays one batch of whole partidos; every learner step gets the partido's result, or its
   * mano's credit (`credit`). */
  private playPartidos(): { steps: Step[]; mean: number } {
    const steps: Step[] = [];
    const mem = [new Memory(), new Memory()];
    const credit = this.o.credit ?? null;
    if ((credit !== null || this.o.replay) && !this.W)
      throw new Error("credit and replay need the partido chances (W)");
    let total = 0;
    for (let i = 0; i < this.o.batch; i++) {
      const me = i & 1;
      const p = new Partido(30, this.rng.int(2));
      if (this.rng.next() < (this.o.randomStart ?? 0.5)) {
        p.score[0] = this.rng.int(30);
        p.score[1] = this.rng.int(30);
      }
      const { rival, poolIndex } = this.drawRival();
      const W = this.poolW[poolIndex] ?? this.W;
      mem[0].reset();
      mem[1].reset();
      const mine: Step[] = [];
      const starts: number[] = [];
      const before: number[] = [];
      while (!p.finished) {
        const d = p.deal(this.rng);
        starts.push(mine.length);
        if (W) before.push(chance(W, p.score[me], p.score[1 - me], d.mano === me));
        this.playMano(d, me, rival, mem, mine, W, this.scrambles());
        p.close();
      }
      const ret = p.winner === me ? 1 : -1;
      this.won(poolIndex, ret > 0 ? 1 : 0);
      total += ret;
      if (credit === null) for (const s of mine) s.ret = ret;
      else creditManos(mine, starts, before, [...before.slice(1), ret > 0 ? 1 : 0], credit);
      for (const s of mine) steps.push(s);
    }
    return { steps, mean: total / this.o.batch };
  }

  /** Plays one batch of sessions of random situations (`situations`). A session's result is
   * its manos' summed change in the chance of the partido, which over a partido from 0-0 is
   * the win or the loss. */
  private playSituations(manos: number): { steps: Step[]; mean: number } {
    const steps: Step[] = [];
    const mem = [new Memory(), new Memory()];
    const credit = this.o.credit;
    if (!this.W || credit === undefined)
      throw new Error("situations need credit and the chances (W)");
    let total = 0;
    for (let i = 0; i < this.o.batch; i++) {
      const me = i & 1;
      const { rival, poolIndex } = this.drawRival();
      const W = this.poolW[poolIndex] ?? this.W;
      mem[0].reset();
      mem[1].reset();
      const mine: Step[] = [];
      const starts: number[] = [];
      const before: number[] = [];
      const after: number[] = [];
      let gain = 0;
      let dealer = this.rng.int(2);
      for (let k = 0; k < manos; k++) {
        const p = new Partido(30, dealer);
        p.score[0] = this.rng.int(30);
        p.score[1] = this.rng.int(30);
        const d = p.deal(this.rng);
        const iMano = d.mano === me;
        starts.push(mine.length);
        before.push(chance(W, p.score[me], p.score[1 - me], iMano));
        this.playMano(d, me, rival, mem, mine, W, this.scrambles());
        p.close();
        after.push(
          p.finished ? (p.winner === me ? 1 : 0) : chance(W, p.score[me], p.score[1 - me], !iMano),
        );
        gain += after[k] - before[k];
        dealer = 1 - dealer;
      }
      this.won(poolIndex, 0.5 + gain);
      total += 2 * gain;
      creditManos(mine, starts, before, after, credit);
      for (const s of mine) steps.push(s);
    }
    return { steps, mean: total / this.o.batch };
  }

  /** One actor-critic update over a batch; returns stats. */
  update(): UpdateStats {
    const batch = this.collect();
    const n = batch.steps.length;
    const { mean, sd } = spread(n, batch.sum, batch.squares);
    const { entropy, vloss } = this.gradient(batch, mean, sd);
    this.step(n);
    return { mean: batch.mean, steps: n, entropy: entropy / (n || 1), vloss: vloss / (n || 1) };
  }

  /** Plays a batch and works out each decision's advantage. */
  collect(): Batch {
    this.results.length = 0;
    const { steps, mean } = this.o.situations
      ? this.playSituations(this.o.situations)
      : this.o.partidos
        ? this.playPartidos()
        : this.play();
    const adv = new Float32Array(steps.length);
    let sum = 0;
    let squares = 0;
    for (let i = 0; i < steps.length; i++) {
      adv[i] = steps[i].ret - this.net.forward(steps[i].x, steps[i].mask, this.p);
      sum += adv[i];
      squares += adv[i] * adv[i];
    }
    return { steps, adv, mean, sum, squares };
  }

  /** Sums the batch's gradient into `g`; `am` and `as` are its advantages' mean and deviation. */
  gradient({ steps, adv }: Batch, am: number, as: number): { entropy: number; vloss: number } {
    const net = this.net;
    const H = net.hidden;
    const w = net.w;
    const g = this.g.fill(0);
    const [w1, b1, w2, b2, wv, bv] = net.offsets;
    const p = this.p;
    const dl = new Float32Array(MACROS);
    const q = new Float32Array(MACROS);
    const dh = new Float32Array(H);
    let ent = 0;
    let vloss = 0;
    if (this.o.magnet) this.anchor.w.set(this.avg);
    for (let i = 0; i < steps.length; i++) {
      const s = steps[i];
      if (this.o.magnet) {
        this.anchor.forward(s.x, s.mask, q);
      }
      const v = net.forward(s.x, s.mask, p);
      const A = (adv[i] - am) / as;
      let H_ = 0;
      for (let a = 0; a < MACROS; a++) if (s.mask[a] && p[a] > 0) H_ -= p[a] * Math.log(p[a]);
      let kl = 0;
      if (this.o.magnet) {
        for (let a = 0; a < MACROS; a++) {
          if (s.mask[a] && p[a] > 0) kl += p[a] * (Math.log(p[a]) - Math.log(Math.max(q[a], 1e-9)));
        }
      }
      // The replayed worths on the returns' scale (2 x chance), as an exact advantage per move.
      const replay = s.q ? ((this.o.replay ?? 0) * 2) / as : 0;
      let worth = 0;
      if (s.q) for (let a = 0; a < MACROS; a++) worth += p[a] * s.q[a];
      ent += H_;
      for (let a = 0; a < MACROS; a++) {
        if (!s.mask[a]) {
          dl[a] = 0;
          continue;
        }
        const lp = Math.log(Math.max(p[a], 1e-9));
        dl[a] = (p[a] - (a === s.a ? 1 : 0)) * A + this.o.entropy * p[a] * (lp + H_);
        if (s.q) dl[a] -= replay * p[a] * (s.q[a] - worth);
        if (this.o.magnet)
          dl[a] += this.o.magnet * p[a] * (lp - Math.log(Math.max(q[a], 1e-9)) - kl);
      }
      const dv = v - s.ret; // d(0.5 (v - ret)^2)
      vloss += dv * dv;
      for (let j = 0; j < H; j++) {
        let sum = w[wv + j] * dv * 0.5;
        for (let a = 0; a < MACROS; a++) sum += w[w2 + a * H + j] * dl[a];
        dh[j] = sum * (1 - net.h[j] * net.h[j]);
      }
      for (let a = 0; a < MACROS; a++) {
        if (!dl[a]) continue;
        g[b2 + a] += dl[a];
        for (let j = 0; j < H; j++) g[w2 + a * H + j] += dl[a] * net.h[j];
      }
      g[bv] += dv * 0.5;
      for (let j = 0; j < H; j++) {
        g[wv + j] += dv * 0.5 * net.h[j];
        g[b1 + j] += dh[j];
        const o = w1 + j * net.inputs;
        for (let k = 0; k < net.nOn; k++) g[o + net.on[k]] += dh[j] * s.x[net.on[k]];
      }
    }
    return { entropy: ent, vloss };
  }

  /** Moves the weights by `g`, summed over `n` decisions. */
  step(n: number): void {
    const w = this.net.w;
    const g = this.g;
    // Adam.
    this.t++;
    const b1c = 1 - 0.9 ** this.t;
    const b2c = 1 - 0.999 ** this.t;
    for (let i = 0; i < w.length; i++) {
      const gi = g[i] / (n || 1);
      this.m[i] = 0.9 * this.m[i] + 0.1 * gi;
      this.v[i] = 0.999 * this.v[i] + 0.001 * gi * gi;
      w[i] -= (this.o.lr * (this.m[i] / b1c)) / (Math.sqrt(this.v[i] / b2c) + 1e-8);
    }
    const e = this.o.ema ?? 0;
    for (let i = 0; i < w.length; i++) this.avg[i] = e * this.avg[i] + (1 - e) * w[i];
  }

  /** The policy to play and keep: the weights' moving average when `ema` is set. */
  played(): Net {
    const w = Float32Array.from(this.o.ema ? this.avg : this.net.w);
    const net = new Net(this.net.hidden, w, this.net.inputs);
    return this.flag >= 0 ? narrow(net, this.flag) : net;
  }

  snapshot(): void {
    this.league.push(this.played());
  }

  spec(name: string): BotSpec {
    return {
      family: "rl",
      name,
      params: { hidden: this.net.hidden, weights: this.played().toString() },
    };
  }
}

/** The same net with more inputs, their weights 0: it plays as before until it learns them. */
export function widen(net: Net, inputs: number): Net {
  const H = net.hidden;
  const out = new Net(H, undefined, inputs);
  const [w1, b1] = net.offsets;
  const [, ob1] = out.offsets;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < net.inputs; i++) out.w[j * inputs + i] = net.w[w1 + j * net.inputs + i];
  }
  out.w.set(net.w.subarray(b1), ob1);
  return out;
}

/** The same net with only its first `inputs` inputs: it plays as if the rest were 0. */
export function narrow(net: Net, inputs: number): Net {
  const out = new Net(net.hidden, undefined, inputs);
  for (let j = 0; j < net.hidden; j++)
    out.w.set(net.w.subarray(j * net.inputs, j * net.inputs + inputs), j * inputs);
  out.w.set(net.w.subarray(net.offsets[1]), out.offsets[1]);
  return out;
}
