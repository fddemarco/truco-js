/**
 * A policy learned by self-play RL (`lab/rl.ts`): a small net reads features of the
 * observation and picks among macro actions (play a card, the cantos, the answers, mazo).
 * Which card to play is the smart bot's rule, so the net learns when to sing and answer.
 *
 * Inputs are the pure-statistics win chances (`TABLES_RANDOM`: random card play, no cantos),
 * the score, the rondas and everything sung so far; reading the rival is left to the net.
 * The weights are a params string (comma-separated), so a policy is plain JSON.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, Duel, NOBODY, PARDA } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { register, type Bot, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";
import { envidoChance, trucoChance, TABLES_RANDOM } from "./odds.ts";
import { SmartBot } from "./smart.ts";

export const FEATURES = 34;
/** Macro actions: a card (the smart bot's), envido, real, falta, truco/retruco/vale cuatro,
 * quiero, no quiero, mazo. */
export const MACROS = 8;

export function macroOf(action: number): number {
  if (action < A.ENVIDO) return 0;
  if (action <= A.FALTA_ENVIDO) return 1 + action - A.ENVIDO;
  if (action <= A.VALE_CUATRO) return 4;
  return 5 + action - A.QUIERO;
}

/** Fills `x` with the observation's features and `mask` with the legal macros. */
export function features(obs: Observation, x: Float32Array, mask: Uint8Array): void {
  const d = obs.d;
  const me = obs.seat;
  const r = obs.rival;
  mask.fill(0);
  for (let i = 0; i < obs.nLegal; i++) mask[macroOf(obs.legal[i])] = 1;
  const envidoOpen = mask[1] || mask[2] || mask[3] || d.envidoPending !== NOBODY;
  const tanto = obs.myTanto();
  let k = 0;
  x[k++] = 1;
  x[k++] = envidoOpen ? envidoChance(d, me, tanto, TABLES_RANDOM) : 0;
  x[k++] = envidoOpen ? 1 : 0;
  x[k++] = trucoChance(d, me, TABLES_RANDOM);
  x[k++] = tanto / 33;
  x[k++] = d.liveScore(me) / 30;
  x[k++] = d.liveScore(r) / 30;
  x[k++] = (d.target - d.liveScore(me)) / 30 < 0.2 ? 1 : 0;
  x[k++] = (d.target - d.liveScore(r)) / 30 < 0.2 ? 1 : 0;
  x[k++] = d.mano === me ? 1 : 0;
  for (let i = 0; i < 2; i++) {
    const res = i < d.rondas ? d.results[i] : -9;
    x[k++] = res === me ? 1 : 0;
    x[k++] = res === r ? 1 : 0;
    x[k++] = res === PARDA ? 1 : 0;
  }
  // The card on the table, if the rival played it this ronda.
  const onTable = d.inRonda === 1 && d.playedBy[d.rondas * 2] === r ? d.played[d.rondas * 2] : -1;
  x[k++] = onTable >= 0 ? RANK[onTable] / 14 : 0;
  let best = 0;
  let sum = 0;
  let n = 0;
  for (let i = me * 3; i < me * 3 + 3; i++) {
    const c = d.hand[i];
    if (c < 0) continue;
    best = Math.max(best, RANK[c]);
    sum += RANK[c];
    n++;
  }
  x[k++] = best / 14;
  x[k++] = n ? sum / n / 14 : 0;
  x[k++] = d.trucoLevel / 3;
  x[k++] = d.trucoAccepted / 3;
  x[k++] = d.trucoHolder === me ? 1 : 0;
  const answering = d.phase === ANSWERING && d.answerableChanter() === r;
  const answeringEnvido = answering && d.envidoPending === r;
  x[k++] = answeringEnvido ? 1 : 0;
  x[k++] = answering && !answeringEnvido ? 1 : 0;
  x[k++] = answeringEnvido ? d.envidoValue(true, me) / 15 : 0;
  // What the rival sang so far.
  let rivalTruco = 0;
  let rivalEnvido = 0;
  let rivalFalta = 0;
  let rivalQuiero = 0;
  let rivalNoQuiero = 0;
  for (let i = 0; i < d.logLen; i++) {
    if (d.log[i] >> 6 !== r) continue;
    const a = d.log[i] & 63;
    if (A.isTruco(a)) rivalTruco++;
    else if (a === A.FALTA_ENVIDO) rivalFalta++;
    else if (A.isEnvido(a)) rivalEnvido++;
    else if (a === A.QUIERO) rivalQuiero++;
    else if (a === A.NO_QUIERO) rivalNoQuiero++;
  }
  x[k++] = rivalTruco / 2;
  x[k++] = rivalEnvido / 2;
  x[k++] = rivalFalta;
  x[k++] = rivalQuiero / 2;
  x[k++] = rivalNoQuiero;
  x[k++] = d.said[r] >= 0 ? d.said[r] / 33 : 0;
  x[k++] = d.envidoDone ? 1 : 0;
  x[k++] = d.envidoDone && d.envidoTeam === me ? 1 : 0;
  x[k++] = d.rondas / 3;
}

/** The rival memory's inputs: totals over the partido, and with `RECENT` more, what the rival
 * did in the last few manos. */
export const MEMORY = 10;
export const RECENT = 4;
/** How much of the recent memory each mano keeps: 0.6 halves it in under two manos. */
const KEEP = 0.6;

/**
 * What this rival did in the earlier manos of the partido, from one seat's own observations:
 * how often it sang truco and envido, how often it folded to my cantos, how often a truco
 * it sang came with weak cards (its played cards' mean truco rank), and how often its envido
 * cantos won when they were querido, raises (real or falta envido) apart: an honest raiser's
 * win and a bluffer's don't look alike (note 0067). Nets trained before the last three
 * inputs read only the first seven. A mano is committed when
 * the next one starts (the scores change every mano), from the last observation of it, so moves
 * after my last turn are missed. `reset` starts a partido.
 *
 * Totals lose the order of the manos. `writeRecent` keeps it: the same habits with the last
 * manos weighing most, so folding first and raising later looks different from the reverse.
 */
export class Memory {
  private readonly last = new Duel();
  private seat = -1;
  private key = -1;
  manos = 0;
  truco = 0;
  envido = 0;
  myCantos = 0;
  folds = 0;
  trucoManos = 0;
  weakTruco = 0;
  /** Its envido cantos that were querido, and how many it won; raises apart. */
  envidoCalled = 0;
  envidoWon = 0;
  raiseCalled = 0;
  raiseWon = 0;
  /** Truco sung, envido sung, envido raised, one of my cantos refused: recent manos most. */
  readonly recent = new Float32Array(RECENT);

  reset(): void {
    this.recent.fill(0);
    this.key = -1;
    this.manos = this.truco = this.envido = this.myCantos = this.folds = 0;
    this.trucoManos = this.weakTruco = 0;
    this.envidoCalled = this.envidoWon = this.raiseCalled = this.raiseWon = 0;
  }

  see(obs: Observation): void {
    const d = obs.d;
    const key = (d.scores[0] * 64 + d.scores[1]) * 2 + d.mano;
    if (this.key >= 0 && key !== this.key) this.commit();
    this.key = key;
    this.seat = obs.seat;
    this.last.copyFrom(d);
  }

  private commit(): void {
    const d = this.last;
    const me = this.seat;
    const r = 1 - me;
    this.manos++;
    let sangTruco = false;
    let sangEnvido = false;
    let raised = false;
    const folds = this.folds;
    for (let i = 0; i < d.logLen; i++) {
      const who = d.log[i] >> 6;
      const a = d.log[i] & 63;
      if (who === me) {
        if (A.isTruco(a) || A.isEnvido(a)) this.myCantos++;
      } else if (A.isTruco(a)) sangTruco = true;
      else if (A.isEnvido(a)) {
        sangEnvido = true;
        if (a !== A.ENVIDO) raised = true;
      } else if (a === A.NO_QUIERO) this.folds++;
    }
    if (sangEnvido && d.envidoDone && d.envidoAccepted) {
      const won = d.envidoTeam === r ? 1 : 0;
      this.envidoCalled++;
      this.envidoWon += won;
      if (raised) {
        this.raiseCalled++;
        this.raiseWon += won;
      }
    }
    if (sangTruco) {
      this.truco++;
      let sum = 0;
      let n = 0;
      for (let i = 0; i < d.rondas * 2 + d.inRonda; i++) {
        if (d.playedBy[i] === r) {
          sum += RANK[d.played[i]];
          n++;
        }
      }
      if (n) {
        this.trucoManos++;
        if (sum / n < 7) this.weakTruco++;
      }
    }
    if (sangEnvido) this.envido++;
    const did = [sangTruco, sangEnvido, raised, this.folds > folds];
    for (let i = 0; i < RECENT; i++)
      this.recent[i] = KEEP * this.recent[i] + (did[i] ? 1 - KEEP : 0);
  }

  /** Writes the RECENT features at x[k...], each from 0 (not lately) to 1 (every mano). */
  writeRecent(x: Float32Array, k: number): void {
    x.set(this.recent, k);
  }

  /** Writes MEMORY features at x[k...], smoothed toward a neutral prior. */
  write(x: Float32Array, k: number): void {
    x[k++] = Math.min(this.manos, 10) / 10;
    x[k++] = (this.truco + 0.5) / (this.manos + 2);
    x[k++] = (this.envido + 0.5) / (this.manos + 2);
    x[k++] = (this.folds + 0.5) / (this.myCantos + 2);
    x[k++] = (this.weakTruco + 0.5) / (this.trucoManos + 2);
    x[k++] = this.trucoManos / 10;
    x[k++] = this.myCantos / 20;
    x[k++] = (this.envidoWon + 1) / (this.envidoCalled + 2);
    x[k++] = (this.raiseWon + 1) / (this.raiseCalled + 2);
    x[k++] = Math.min(this.raiseCalled, 5) / 5;
  }
}

/** A one-hidden-layer net with a policy head (MACROS logits) and a value head. */
export class Net {
  readonly hidden: number;
  /** Input size: FEATURES, plus MEMORY with the rival memory, plus RECENT with its order. */
  readonly inputs: number;
  readonly w: Float32Array;
  readonly h: Float32Array;
  /** Offsets of W1, b1, W2, b2, Wv, bv in `w`. */
  readonly offsets: readonly [number, number, number, number, number, number];
  /** Which inputs aren't 0 in the last `forward`: most are, and they add nothing. */
  readonly on: Int32Array;
  nOn = 0;
  constructor(hidden: number, w?: Float32Array, inputs = FEATURES) {
    this.hidden = hidden;
    this.inputs = inputs;
    this.h = new Float32Array(hidden);
    this.w = w ?? new Float32Array(Net.size(hidden, inputs));
    this.on = new Int32Array(inputs);
    const b1 = hidden * inputs;
    const w2 = b1 + hidden;
    const b2 = w2 + MACROS * hidden;
    const wv = b2 + MACROS;
    this.offsets = [0, b1, w2, b2, wv, wv + hidden];
  }

  static size(hidden: number, inputs = FEATURES): number {
    return hidden * inputs + hidden + MACROS * hidden + MACROS + hidden + 1;
  }

  /** Writes masked softmax probabilities to `p` and returns the value. */
  forward(x: Float32Array, mask: Uint8Array, p: Float32Array): number {
    const H = this.hidden;
    const I = this.inputs;
    const { w, h, on } = this;
    const [w1, b1, w2, b2, wv, bv] = this.offsets;
    let n = 0;
    for (let i = 0; i < I; i++) if (x[i] !== 0) on[n++] = i;
    this.nOn = n;
    for (let j = 0; j < H; j++) {
      let s = w[b1 + j];
      const o = w1 + j * I;
      for (let k = 0; k < n; k++) s += w[o + on[k]] * x[on[k]];
      h[j] = Math.tanh(s);
    }
    let max = -Infinity;
    for (let a = 0; a < MACROS; a++) {
      if (!mask[a]) continue;
      let s = w[b2 + a];
      const o = w2 + a * H;
      for (let j = 0; j < H; j++) s += w[o + j] * h[j];
      p[a] = s;
      if (s > max) max = s;
    }
    let z = 0;
    for (let a = 0; a < MACROS; a++) {
      if (!mask[a]) {
        p[a] = 0;
        continue;
      }
      p[a] = Math.exp(p[a] - max);
      z += p[a];
    }
    for (let a = 0; a < MACROS; a++) p[a] /= z;
    let v = w[bv];
    for (let j = 0; j < H; j++) v += w[wv + j] * h[j];
    return v;
  }

  toString(): string {
    return Array.from(this.w, (v) => Math.round(v * 1e4) / 1e4).join(",");
  }

  /** The input size follows from the weights' length. */
  static parse(hidden: number, s: string): Net {
    const w = Float32Array.from(s.split(","), Number);
    const inputs = (w.length - Net.size(hidden, 0)) / hidden;
    return new Net(hidden, w, inputs);
  }
}

/** Picks the most likely legal macro (`greedy`, the default for play) or samples it. */
export class RlBot implements Bot {
  readonly name = "rl";
  readonly net: Net;
  readonly greedy: boolean;
  private readonly cards = new SmartBot({ lead1: "low", lead2: "low" });
  private readonly x = new Float32Array(FEATURES + MEMORY + RECENT);
  /** The last decision: its legal macros and the policy over them. */
  readonly mask = new Uint8Array(MACROS);
  readonly p = new Float32Array(MACROS);
  /** The rival memory, when the net takes it (its inputs say so). */
  readonly memory: Memory | null;
  /** `clutch`: never answer no quiero, nor go to the mazo, when that alone hands the rival
   * the partido (note 0069): a refusal there loses for sure, any other answer may not. */
  readonly clutch: boolean;
  private readonly scratch = new Duel();

  constructor(params: Params = {}) {
    const hidden = Number(params.hidden ?? 32);
    const inputs = Number(params.memory ?? 0) ? FEATURES + MEMORY : FEATURES;
    this.net = params.weights
      ? Net.parse(hidden, String(params.weights))
      : new Net(hidden, undefined, inputs);
    this.memory = this.net.inputs > FEATURES ? new Memory() : null;
    this.greedy = Number(params.greedy ?? 1) === 1;
    this.clutch = Number(params.clutch ?? 0) === 1;
  }

  /** Masks out no quiero and the mazo where either ends the partido for the rival. */
  private maskLosingFolds(obs: Observation): void {
    const r = 1 - obs.seat;
    let others = 0;
    for (let a = 0; a < MACROS; a++) if (this.mask[a] && a < 6) others++;
    if (!others) return;
    for (const [macro, action] of [
      [6, A.NO_QUIERO],
      [7, A.MAZO],
    ]) {
      if (!this.mask[macro] || !obs.isLegal(action)) continue;
      const d = this.scratch.copyFrom(obs.d);
      d.apply(action);
      if (d.liveScore(r) >= d.target) this.mask[macro] = 0;
    }
  }

  reset(): void {
    this.memory?.reset();
  }

  /** The macro to play. */
  choose(obs: Observation, rng: Rng): number {
    features(obs, this.x, this.mask);
    if (this.clutch) this.maskLosingFolds(obs);
    if (this.memory) {
      this.memory.see(obs);
      this.memory.write(this.x, FEATURES);
      this.memory.writeRecent(this.x, FEATURES + MEMORY);
    }
    this.net.forward(this.x, this.mask, this.p);
    if (this.greedy) {
      let best = -1;
      for (let a = 0; a < MACROS; a++)
        if (this.mask[a] && (best < 0 || this.p[a] > this.p[best])) best = a;
      return best;
    }
    let u = rng.next();
    for (let a = 0; a < MACROS; a++) {
      if (!this.mask[a]) continue;
      u -= this.p[a];
      if (u <= 0) return a;
    }
    for (let a = MACROS - 1; a >= 0; a--) if (this.mask[a]) return a;
    return 0;
  }

  act(obs: Observation, rng: Rng): number {
    return actionFor(obs, this.choose(obs, rng), this.cards);
  }
}

/** The engine action for a macro: the smart bot's card, or the legal canto it names. */
export function actionFor(obs: Observation, macro: number, cards: SmartBot): number {
  if (macro === 0) return cards.cardFor(obs);
  for (let i = 0; i < obs.nLegal; i++) if (macroOf(obs.legal[i]) === macro) return obs.legal[i];
  return obs.legal[0];
}

register("rl", (params) => new RlBot(params));
