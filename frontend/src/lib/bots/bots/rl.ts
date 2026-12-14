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
import { ANSWERING, NOBODY, PARDA } from "../sim/duel.ts";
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

/** A one-hidden-layer net with a policy head (MACROS logits) and a value head. */
export class Net {
  readonly hidden: number;
  readonly w: Float32Array;
  readonly h: Float32Array;
  constructor(hidden: number, w?: Float32Array) {
    this.hidden = hidden;
    this.h = new Float32Array(hidden);
    this.w = w ?? new Float32Array(Net.size(hidden));
  }

  static size(hidden: number): number {
    return hidden * FEATURES + hidden + MACROS * hidden + MACROS + hidden + 1;
  }

  /** Offsets of W1, b1, W2, b2, Wv, bv in `w`. */
  get offsets(): [number, number, number, number, number, number] {
    const H = this.hidden;
    const w1 = 0;
    const b1 = H * FEATURES;
    const w2 = b1 + H;
    const b2 = w2 + MACROS * H;
    const wv = b2 + MACROS;
    return [w1, b1, w2, b2, wv, wv + H];
  }

  /** Writes masked softmax probabilities to `p` and returns the value. */
  forward(x: Float32Array, mask: Uint8Array, p: Float32Array): number {
    const H = this.hidden;
    const w = this.w;
    const [w1, b1, w2, b2, wv, bv] = this.offsets;
    for (let j = 0; j < H; j++) {
      let s = w[b1 + j];
      const o = w1 + j * FEATURES;
      for (let i = 0; i < FEATURES; i++) s += w[o + i] * x[i];
      this.h[j] = Math.tanh(s);
    }
    let max = -Infinity;
    for (let a = 0; a < MACROS; a++) {
      if (!mask[a]) continue;
      let s = w[b2 + a];
      const o = w2 + a * H;
      for (let j = 0; j < H; j++) s += w[o + j] * this.h[j];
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
    for (let j = 0; j < H; j++) v += w[wv + j] * this.h[j];
    return v;
  }

  toString(): string {
    return Array.from(this.w, (v) => Math.round(v * 1e4) / 1e4).join(",");
  }

  static parse(hidden: number, s: string): Net {
    return new Net(hidden, Float32Array.from(s.split(","), Number));
  }
}

/** Picks the most likely legal macro (`greedy`, the default for play) or samples it. */
export class RlBot implements Bot {
  readonly name = "rl";
  readonly net: Net;
  readonly greedy: boolean;
  private readonly cards = new SmartBot({ lead1: "low", lead2: "low" });
  private readonly x = new Float32Array(FEATURES);
  private readonly mask = new Uint8Array(MACROS);
  private readonly p = new Float32Array(MACROS);

  constructor(params: Params = {}) {
    const hidden = Number(params.hidden ?? 32);
    this.net = params.weights ? Net.parse(hidden, String(params.weights)) : new Net(hidden);
    this.greedy = Number(params.greedy ?? 1) === 1;
  }

  /** The macro to play, or -1 when only one is legal. */
  choose(obs: Observation, rng: Rng): number {
    features(obs, this.x, this.mask);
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
