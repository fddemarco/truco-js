/**
 * The `deep` family: a policy net with two hidden layers that sees the cards themselves and
 * picks which one to play, where `rl` has one small layer, reads summaries and leaves the card
 * to a fixed rule. Trained by `lab/deep.ts`.
 *
 * - Inputs: what `rl` reads (win chances, score, cantos) plus one-hot cards by truco rank (in
 *   hand, and played by each side in each ronda), the score, the tanto, the tanto the rival
 *   said, and who sang what in which ronda. Most are 0, so the first layer costs little.
 * - Moves: one per card in hand, strongest first, then the cantos and answers (`MOVES`).
 * - What it remembers of the rival (`history`): "stats", the counts `rl` keeps (`Memory`); or
 *   those plus a context learned from every earlier mano of the partido, written as a token
 *   (`writeToken`): "set" averages the tokens' embeddings, "gru" reads them in order.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { Duel, NOBODY, PARDA } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { register, type Bot, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";
import { features, FEATURES, macroOf, MACROS, Memory, MEMORY, RECENT } from "./rl.ts";
import { SmartBot } from "./smart.ts";

/** Moves: the cards in hand (strongest first), then envido, real, falta, truco or its raise,
 * quiero, no quiero, mazo. */
export const SLOTS = 3;
export const MOVES = SLOTS + MACROS - 1;
export const NO_QUIERO = MOVES - 2;
export const MAZO = MOVES - 1;

const RANKS = 14;
const SCORES = 31;
const TANTOS = 34;
/** Cantos and answers, by who said them and in which ronda. */
const SAID = 9 * 2 * 3;
const EXTRA = 12;
const HAND = FEATURES + MEMORY + RECENT;
const PLAYED = HAND + 3 * RANKS;
const LACKS = PLAYED + 2 * 3 * RANKS;
const TANTO = LACKS + 2 * SCORES;
const RIVAL_TANTO = TANTO + TANTOS;
const SPOKEN = RIVAL_TANTO + TANTOS;
const MORE = SPOKEN + SAID;
export const INPUTS = MORE + EXTRA;

/** A sparse vector: the inputs that aren't 0. */
export class Sparse {
  readonly at: Int16Array;
  readonly value: Float32Array;
  n = 0;

  constructor(size = INPUTS) {
    this.at = new Int16Array(size);
    this.value = new Float32Array(size);
  }

  add(at: number, value: number): void {
    if (value === 0) return;
    this.at[this.n] = at;
    this.value[this.n++] = value;
  }
}

const dense = new Float32Array(FEATURES);
const macros = new Uint8Array(MACROS);

/** My cards in hand, strongest first, into `slots` (-1 when there are fewer). */
export function sortSlots(obs: Observation, slots: Int8Array): void {
  slots.fill(-1);
  const n = obs.myCards(slots);
  for (let i = 1; i < n; i++)
    for (let j = i; j > 0 && RANK[slots[j]] > RANK[slots[j - 1]]; j--) {
      const c = slots[j];
      slots[j] = slots[j - 1];
      slots[j - 1] = c;
    }
}

/** Fills `x` with the observation (all but the memory), `mask` with the legal moves and
 * `slots` with the cards behind the first three. */
export function read(obs: Observation, x: Sparse, mask: Uint8Array, slots: Int8Array): void {
  const d = obs.d;
  const me = obs.seat;
  const r = obs.rival;
  x.n = 0;
  features(obs, dense, macros);
  for (let i = 0; i < FEATURES; i++) x.add(i, dense[i]);
  sortSlots(obs, slots);
  mask.fill(0);
  for (let s = 0; s < SLOTS; s++) {
    if (slots[s] < 0) continue;
    x.add(HAND + s * RANKS + RANK[slots[s]] - 1, 1);
    // Two cards of the same rank are the same move.
    if (macros[0] && (s === 0 || RANK[slots[s]] !== RANK[slots[s - 1]])) mask[s] = 1;
  }
  for (let m = 1; m < MACROS; m++) mask[SLOTS + m - 1] = macros[m];
  const played = d.rondas * 2 + d.inRonda;
  for (let i = 0; i < played; i++) {
    const who = d.playedBy[i] === me ? 0 : 1;
    x.add(PLAYED + ((i >> 1) * 2 + who) * RANKS + RANK[d.played[i]] - 1, 1);
  }
  const lacks = (seat: number) => Math.max(0, Math.min(SCORES - 1, d.target - d.liveScore(seat)));
  x.add(LACKS + lacks(me), 1);
  x.add(LACKS + SCORES + lacks(r), 1);
  x.add(TANTO + obs.myTanto(), 1);
  if (d.said[r] >= 0) x.add(RIVAL_TANTO + d.said[r], 1);
  let cards = 0;
  for (let i = 0; i < d.logLen; i++) {
    const a = d.log[i] & 63;
    if (a < A.ENVIDO) cards++;
    else {
      const who = d.log[i] >> 6 === me ? 0 : 1;
      const at = SPOKEN + ((cards >> 1) * 2 + who) * 9 + a - A.ENVIDO;
      // Said twice in one ronda (envido, envido) counts twice.
      let k = 0;
      while (k < x.n && x.at[k] !== at) k++;
      if (k < x.n) x.value[k] += 1;
      else x.add(at, 1);
    }
  }
  let k = MORE;
  const leads = d.inRonda === 0;
  x.add(k++, leads ? 1 : 0);
  // The envido: what is on the table if querido and if not, and what it gave.
  const pending = d.envidoPending !== NOBODY;
  x.add(k++, pending ? d.envidoValue(true, me) / 15 : 0);
  x.add(k++, pending ? d.envidoValue(true, r) / 15 : 0);
  x.add(k++, pending ? d.envidoValue(false, r) / 5 : 0);
  x.add(k++, d.envidoDone ? d.envidoPoints / 5 : 0);
  // The rival said "son buenas": its tanto is no better than mine.
  x.add(k++, d.envidoDone && d.envidoAccepted && d.said[r] < 0 ? 1 : 0);
  // The truco: whether an answer is due, and whether losing what is at stake ends the partido.
  x.add(k++, d.trucoPending !== NOBODY ? 1 : 0);
  x.add(k++, d.trucoAccepted + 1 >= lacks(r) ? 1 : 0);
  x.add(k++, d.trucoAccepted + 1 >= lacks(me) ? 1 : 0);
  if (d.inRonda === 1 && d.playedBy[d.rondas * 2] === r) {
    // How many of my cards beat the one on the table, and whether one ties it.
    const toBeat = RANK[d.played[d.rondas * 2]];
    let beat = 0;
    let tie = 0;
    for (let s = 0; s < SLOTS; s++) {
      if (slots[s] < 0) continue;
      if (RANK[slots[s]] > toBeat) beat++;
      else if (RANK[slots[s]] === toBeat) tie = 1;
    }
    x.add(k, beat / 3);
    x.add(k + 1, tie);
    x.add(k + 2, beat === 0 ? 1 : 0);
  }
}

/** What a weaker bot leaves out of what it reads (`beginner.ts`): how the partido stands, the
 * cards of the rondas already closed, or what was sung and said in this mano. */
export const FORGETS = ["score", "played", "said"] as const;
export type Forgets = (typeof FORGETS)[number];

/** Whether input `i` tells what is forgotten. The first ones are `features`' (`rl.ts`). */
const TELLS: Record<Forgets, (i: number, d: Duel) => boolean> = {
  score: (i) => (i >= 5 && i <= 8) || (i >= LACKS && i < TANTO) || i === MORE + 7 || i === MORE + 8,
  played: (i, d) => i >= PLAYED && i < PLAYED + d.rondas * 2 * RANKS,
  said: (i) => (i >= 25 && i <= 30) || (i >= RIVAL_TANTO && i < MORE),
};

/** Takes out of `x` what is forgotten. */
export function forget(x: Sparse, d: Duel, what: readonly Forgets[]): void {
  let n = 0;
  for (let k = 0; k < x.n; k++) {
    if (what.some((w) => TELLS[w](x.at[k], d))) continue;
    x.at[n] = x.at[k];
    x.value[n++] = x.value[k];
  }
  x.n = n;
}

/** Size of a mano's token. */
export const TOKEN = 24 + SAID;

/**
 * Writes what `seat` knows of a finished mano, from the last it saw of it (`d`) and the score
 * after it: who sang what and when, the cards the rival showed, the tantos, the points.
 */
export function writeToken(
  d: Duel,
  seat: number,
  mine: number,
  theirs: number,
  t: Float32Array,
): void {
  const r = 1 - seat;
  t.fill(0);
  let k = 0;
  t[k++] = 1;
  t[k++] = d.mano === seat ? 1 : 0;
  t[k++] = (mine - d.scores[seat]) / 4;
  t[k++] = (theirs - d.scores[r]) / 4;
  t[k++] = d.scores[seat] / 30;
  t[k++] = d.scores[r] / 30;
  t[k++] = d.tantoOf(seat) / 33;
  t[k++] = d.said[r] >= 0 ? d.said[r] / 33 : 0;
  t[k++] = d.said[r] >= 0 ? 1 : 0;
  t[k++] = d.envidoDone && d.envidoAccepted ? 1 : 0;
  t[k++] = d.envidoDone && d.envidoTeam === r ? 1 : 0;
  t[k++] = d.trucoAccepted / 3;
  const played = d.rondas * 2 + d.inRonda;
  for (let i = 0; i < played; i++)
    if (d.playedBy[i] === r) {
      t[k + (i >> 1)] = RANK[d.played[i]] / 14;
      t[k + 3 + (i >> 1)] = 1;
    }
  k += 6;
  for (let i = 0; i < d.rondas; i++) {
    t[k + i * 2] = d.results[i] === seat ? 1 : 0;
    t[k + i * 2 + 1] = d.results[i] === PARDA ? 1 : 0;
  }
  k += 6;
  let cards = 0;
  for (let i = 0; i < d.logLen; i++) {
    const a = d.log[i] & 63;
    if (a < A.ENVIDO) cards++;
    else {
      const who = d.log[i] >> 6 === seat ? 0 : 1;
      t[k + (Math.min(2, cards >> 1) * 2 + who) * 9 + a - A.ENVIDO] += 1;
    }
  }
}

export type HistoryKind = "stats" | "set" | "gru";
/** `inputs`: how many the first layer reads, if not this family's (`teamdeep.ts`). */
export type Shape = { hidden: number; history: HistoryKind; inputs?: number };
/** Size of the learned context. */
export const CONTEXT = 32;

/** Rows x columns of each block of weights, in order. */
function blocks({ hidden: H, history, inputs = INPUTS }: Shape): [string, number, number][] {
  const C = CONTEXT;
  const out: [string, number, number][] = [
    ["w1", inputs, H],
    ["b1", 1, H],
    ["w2", H, H],
    ["b2", 1, H],
    ["wp", H, MOVES],
    ["bp", 1, MOVES],
  ];
  if (history === "stats") return out;
  out.push(["wc", C, H]);
  for (const gate of history === "set" ? ["n"] : ["z", "r", "n"]) {
    out.push([`t${gate}`, TOKEN, C], [`b${gate}`, 1, C]);
    if (history === "gru") out.push([`u${gate}`, C, C]);
  }
  return out;
}

/** out += the rows of `w` at `rows` (offsets) times `values`. Four rows at a time: most of the
 * net's time goes here, and that halves it. */
function addScaled(
  w: Float32Array,
  rows: Int32Array,
  values: Float32Array,
  n: number,
  out: Float32Array,
): void {
  const width = out.length;
  let k = 0;
  for (; k + 3 < n; k += 4) {
    const a = rows[k];
    const b = rows[k + 1];
    const c = rows[k + 2];
    const d = rows[k + 3];
    const x = values[k];
    const y = values[k + 1];
    const z = values[k + 2];
    const v = values[k + 3];
    for (let j = 0; j < width; j++)
      out[j] += w[a + j] * x + w[b + j] * y + w[c + j] * z + w[d + j] * v;
  }
  for (; k < n; k++) {
    const a = rows[k];
    const x = values[k];
    for (let j = 0; j < width; j++) out[j] += w[a + j] * x;
  }
}

const rowsAt = new Int32Array(1024);
const rowValues = new Float32Array(1024);

/** out += Wᵀx for a dense x, skipping its zeros; W is `x.length` rows as wide as `out`. */
function addRows(w: Float32Array, o: number, x: Float32Array, out: Float32Array): void {
  let n = 0;
  for (let i = 0; i < x.length; i++) {
    if (x[i] === 0) continue;
    rowsAt[n] = o + i * out.length;
    rowValues[n++] = x[i];
  }
  addScaled(w, rowsAt, rowValues, n, out);
}

/** The gradient of `addRows`: into the weights' `g` and, if given, into x's `dx`. */
function backRows(
  w: Float32Array,
  g: Float32Array,
  o: number,
  x: Float32Array,
  dout: Float32Array,
  dx: Float32Array | null,
): void {
  const width = dout.length;
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    const row = o + i * width;
    if (v !== 0) for (let j = 0; j < width; j++) g[row + j] += dout[j] * v;
    if (dx) {
      let s = 0;
      for (let j = 0; j < width; j++) s += w[row + j] * dout[j];
      dx[i] += s;
    }
  }
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

/** One step of the context: what the backward pass needs of it. */
export type ContextStep = {
  token: Float32Array;
  before: Float32Array;
  z: Float32Array;
  r: Float32Array;
  n: Float32Array;
  kept: Float32Array;
  after: Float32Array;
};

/** Another way to work out `forward` up to the logits and `backward`, to the same results, on
 * its own copy of the weights: the lab's (`lab/netSimd.ts`). */
export type Passes = {
  /** Takes the weights. */
  load(w: Float32Array): void;
  forward(x: Sparse, logits: Float32Array): void;
  /** Adds the gradient to one it keeps. */
  backward(x: Sparse, dlogits: Float32Array): void;
  /** Adds the gradient kept so far to `g`, and starts another. */
  settle(g: Float32Array): void;
};

export class DeepNet {
  /** Makes the `Passes` of a net, or null for one that can't have them. Nobody sets it in the
   * browser. */
  static passes: ((net: DeepNet) => Passes | null) | null = null;
  /** This net's, made at its first pass. */
  private fast: Passes | null | undefined;
  private stale = true;
  readonly shape: Shape;
  readonly w: Float32Array;
  readonly at: Record<string, number> = {};
  private readonly h1: Float32Array;
  private readonly a2: Float32Array;
  private readonly h2: Float32Array;
  readonly logits = new Float32Array(MOVES);
  private readonly d2: Float32Array;
  private readonly d1: Float32Array;

  constructor(shape: Shape, w?: Float32Array) {
    this.shape = shape;
    let size = 0;
    for (const [name, rows, cols] of blocks(shape)) {
      this.at[name] = size;
      size += rows * cols;
    }
    this.w = w ?? new Float32Array(size);
    if (this.w.length !== size) throw new Error(`deep: ${this.w.length} weights, not ${size}`);
    this.h1 = new Float32Array(shape.hidden);
    this.a2 = new Float32Array(shape.hidden);
    this.h2 = new Float32Array(shape.hidden);
    this.d1 = new Float32Array(shape.hidden);
    this.d2 = new Float32Array(shape.hidden);
  }

  /** Random weights; the last layer starts near flat. */
  init(rng: Rng): this {
    for (const [name, rows, cols] of blocks(this.shape)) {
      const bias = name[0] === "b";
      const scale = name === "w1" ? 0.15 : name === "wp" ? 0.02 : 1 / Math.sqrt(rows);
      for (let i = 0; i < rows * cols; i++)
        this.w[this.at[name] + i] = bias ? 0 : (rng.next() * 2 - 1) * scale;
    }
    return this;
  }

  /** Its weights were written: with `Passes`, it must be told. */
  changed(): void {
    this.stale = true;
  }

  /** Its `Passes`, with the weights up to date. */
  private quick(): Passes | null {
    this.fast ??= DeepNet.passes?.(this) ?? null;
    if (this.fast && this.stale) this.fast.load(this.w);
    this.stale = false;
    return this.fast;
  }

  /** With `Passes`, `backward` keeps the gradient: this adds it to `g`. */
  settle(g: Float32Array): void {
    this.fast?.settle(g);
  }

  /** Writes the masked softmax to `p`. `context` is what `ContextTape` or `Recall` holds. */
  forward(x: Sparse, context: Float32Array | null, mask: Uint8Array, p: Float32Array): void {
    const fast = DeepNet.passes && this.quick();
    if (fast) fast.forward(x, this.logits);
    else this.toLogits(x, context);
    const { logits } = this;
    let max = -Infinity;
    for (let a = 0; a < MOVES; a++) if (mask[a] && logits[a] > max) max = logits[a];
    let sum = 0;
    for (let a = 0; a < MOVES; a++) sum += p[a] = mask[a] ? Math.exp(logits[a] - max) : 0;
    for (let a = 0; a < MOVES; a++) p[a] /= sum;
  }

  private toLogits(x: Sparse, context: Float32Array | null): void {
    const H = this.shape.hidden;
    const { w, h1, a2, h2, logits, at } = this;
    for (let j = 0; j < H; j++) h1[j] = w[at.b1 + j];
    for (let k = 0; k < x.n; k++) rowsAt[k] = at.w1 + x.at[k] * H;
    addScaled(w, rowsAt, x.value, x.n, h1);
    if (context) addRows(w, at.wc, context, h1);
    for (let j = 0; j < H; j++) if (h1[j] < 0) h1[j] = 0;
    for (let j = 0; j < H; j++) a2[j] = w[at.b2 + j];
    addRows(w, at.w2, h1, a2);
    for (let j = 0; j < H; j++) h2[j] = h1[j] + (a2[j] > 0 ? a2[j] : 0);
    for (let a = 0; a < MOVES; a++) logits[a] = w[at.bp + a];
    addRows(w, at.wp, h2, logits);
  }

  /** Adds to `g` the gradient of the last `forward`, given the loss's by logit; and to
   * `dcontext` the context's. With `Passes`, `g` has it after `settle`. */
  backward(
    x: Sparse,
    context: Float32Array | null,
    dlogits: Float32Array,
    g: Float32Array,
    dcontext: Float32Array | null,
  ): void {
    const fast = DeepNet.passes && this.quick();
    if (fast) return fast.backward(x, dlogits);
    const H = this.shape.hidden;
    const { w, h1, a2, h2, d1, d2, at } = this;
    for (let a = 0; a < MOVES; a++) g[at.bp + a] += dlogits[a];
    d2.fill(0);
    backRows(w, g, at.wp, h2, dlogits, d2);
    d1.set(d2); // the skip from h1 to h2
    for (let j = 0; j < H; j++) {
      if (a2[j] <= 0) d2[j] = 0;
      g[at.b2 + j] += d2[j];
    }
    for (let i = 0; i < H; i++) {
      const v = h1[i];
      if (v <= 0) {
        d1[i] = 0;
        continue;
      }
      const row = at.w2 + i * H;
      let s = 0;
      for (let j = 0; j < H; j++) {
        s += w[row + j] * d2[j];
        g[row + j] += d2[j] * v;
      }
      d1[i] += s;
    }
    for (let j = 0; j < H; j++) g[at.b1 + j] += d1[j];
    for (let k = 0; k < x.n; k++) {
      const v = x.value[k];
      const row = at.w1 + x.at[k] * H;
      for (let j = 0; j < H; j++) g[row + j] += d1[j] * v;
    }
    if (context) backRows(w, g, at.wc, context, d1, dcontext);
  }

  /** The context after one more mano. For "set" the context kept is the sum of the
   * embeddings; `seen` divides it when read. */
  step(before: Float32Array, token: Float32Array): ContextStep {
    const C = CONTEXT;
    const { w, at } = this;
    const gate = (name: string, state: Float32Array | null) => {
      const out = Float32Array.from(w.subarray(at[`b${name}`], at[`b${name}`] + C));
      addRows(w, at[`t${name}`], token, out);
      if (state) addRows(w, at[`u${name}`], state, out);
      return out;
    };
    const after = new Float32Array(C);
    if (this.shape.history === "set") {
      const n = gate("n", null);
      for (let j = 0; j < C; j++) after[j] = before[j] + (n[j] > 0 ? n[j] : 0);
      return { token, before, z: n, r: n, n, kept: n, after };
    }
    const z = gate("z", before).map(sigmoid);
    const r = gate("r", before).map(sigmoid);
    const kept = before.map((v, j) => v * r[j]);
    const n = gate("n", kept).map(Math.tanh);
    for (let j = 0; j < C; j++) after[j] = (1 - z[j]) * before[j] + z[j] * n[j];
    return { token, before, z, r, n, kept, after };
  }

  /** Adds a step's gradient to `g` given the loss's by its `after`; returns its `before`'s. */
  unstep(s: ContextStep, dafter: Float32Array, g: Float32Array): Float32Array {
    const C = CONTEXT;
    const { w, at } = this;
    const back = (
      name: string,
      d: Float32Array,
      state: Float32Array | null,
      ds: Float32Array | null,
    ) => {
      for (let j = 0; j < C; j++) g[at[`b${name}`] + j] += d[j];
      backRows(w, g, at[`t${name}`], s.token, d, null);
      if (state) backRows(w, g, at[`u${name}`], state, d, ds);
    };
    if (this.shape.history === "set") {
      back(
        "n",
        dafter.map((v, j) => (s.n[j] > 0 ? v : 0)),
        null,
        null,
      );
      return dafter;
    }
    const dbefore = dafter.map((v, j) => v * (1 - s.z[j]));
    const dkept = new Float32Array(C);
    back(
      "n",
      dafter.map((v, j) => v * s.z[j] * (1 - s.n[j] * s.n[j])),
      s.kept,
      dkept,
    );
    back(
      "z",
      dafter.map((v, j) => v * (s.n[j] - s.before[j]) * s.z[j] * (1 - s.z[j])),
      s.before,
      dbefore,
    );
    back(
      "r",
      dkept.map((v, j) => v * s.before[j] * s.r[j] * (1 - s.r[j])),
      s.before,
      dbefore,
    );
    for (let j = 0; j < C; j++) dbefore[j] += dkept[j] * s.r[j];
    return dbefore;
  }

  /** What the net reads of a context after `seen` manos. */
  static readable(shape: Shape, state: Float32Array, seen: number): Float32Array {
    return shape.history === "set" ? state.map((v) => v / (seen + 1)) : state;
  }

  /** The weights as text: each block's scale, then 8-bit weights in base64. */
  toString(): string {
    const scales: string[] = [];
    const bytes = new Uint8Array(this.w.length);
    for (const [name, rows, cols] of blocks(this.shape)) {
      const o = this.at[name];
      let max = 1e-9;
      for (let i = 0; i < rows * cols; i++) max = Math.max(max, Math.abs(this.w[o + i]));
      const scale = Number((max / 127).toPrecision(6));
      scales.push(String(scale));
      for (let i = 0; i < rows * cols; i++) bytes[o + i] = Math.round(this.w[o + i] / scale) & 255;
    }
    let text = "";
    for (let i = 0; i < bytes.length; i += 8192)
      text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return `${scales.join(",")};${btoa(text)}`;
  }

  static parse(shape: Shape, s: string): DeepNet {
    const [scales, data] = s.split(";");
    const text = atob(data);
    const net = new DeepNet(shape);
    if (text.length !== net.w.length)
      throw new Error(`deep: ${text.length} weights, not ${net.w.length}`);
    const scale = scales.split(",").map(Number);
    for (const [b, [name, rows, cols]] of blocks(shape).entries())
      for (let i = net.at[name]; i < net.at[name] + rows * cols; i++)
        net.w[i] = ((text.charCodeAt(i) << 24) >> 24) * scale[b];
    return net;
  }
}

/** What a seat remembers of the partido: `rl`'s counts and, when the net has one, its context.
 * A mano is added when the next one starts, like `Memory`. */
export class Recall {
  readonly net: DeepNet;
  readonly stats = new Memory();
  private readonly last = new Duel();
  private key = -1;
  private seat = -1;
  private state: Float32Array = new Float32Array(CONTEXT);
  seen = 0;
  context: Float32Array | null;
  /** Every mano's token so far, kept for training (`keep`). */
  readonly tokens: Float32Array[] = [];
  private readonly keep: boolean;
  private readonly counts = new Float32Array(MEMORY + RECENT);

  constructor(net: DeepNet, keep = false) {
    this.net = net;
    this.keep = keep;
    this.context = net.shape.history === "stats" ? null : new Float32Array(CONTEXT);
  }

  reset(): void {
    this.stats.reset();
    this.key = -1;
    this.seen = 0;
    this.tokens.length = 0;
    this.state = new Float32Array(CONTEXT);
    if (this.context) this.context = new Float32Array(CONTEXT);
  }

  see(obs: Observation): void {
    const d = obs.d;
    this.stats.see(obs);
    if (!this.context) return;
    const key = (d.scores[0] * 64 + d.scores[1]) * 2 + d.mano;
    if (this.key >= 0 && key !== this.key) {
      const token = new Float32Array(TOKEN);
      writeToken(this.last, this.seat, d.scores[this.seat], d.scores[1 - this.seat], token);
      this.state = this.net.step(this.state, token).after;
      this.seen++;
      this.context = DeepNet.readable(this.net.shape, this.state, this.seen);
      if (this.keep) this.tokens.push(token);
    }
    this.key = key;
    this.seat = obs.seat;
    this.last.copyFrom(d);
  }

  /** Adds the counts to the inputs. */
  write(x: Sparse): void {
    this.stats.write(this.counts, 0);
    this.stats.writeRecent(this.counts, MEMORY);
    for (let i = 0; i < this.counts.length; i++) x.add(FEATURES + i, this.counts[i]);
  }
}

/** The engine action behind a move. */
export function actionOf(obs: Observation, move: number, slots: Int8Array): number {
  if (move < SLOTS) return slots[move];
  for (let i = 0; i < obs.nLegal; i++)
    if (macroOf(obs.legal[i]) === move - SLOTS + 1) return obs.legal[i];
  return obs.legal[0];
}

const scratch = new Duel();

/** Masks out no quiero and the mazo where either alone hands the rival the partido (`clutch`
 * in `rl.ts`, note 0069). */
export function maskLosingFolds(obs: Observation, mask: Uint8Array): void {
  let others = 0;
  for (let a = 0; a < NO_QUIERO; a++) others += mask[a];
  if (!others) return;
  for (const [move, action] of [
    [NO_QUIERO, A.NO_QUIERO],
    [MAZO, A.MAZO],
  ]) {
    if (!mask[move]) continue;
    const d = scratch.copyFrom(obs.d);
    d.apply(action);
    if (d.liveScore(1 - obs.seat) >= d.target) mask[move] = 0;
  }
}

/** Plays the likeliest legal move; `cards: 0` leaves the card to the smart bot's rule, as in
 * `rl`. */
export class DeepBot implements Bot {
  readonly name = "deep";
  readonly net: DeepNet;
  readonly recall: Recall;
  readonly picksCards: boolean;
  readonly x = new Sparse();
  readonly mask = new Uint8Array(MOVES);
  readonly slots = new Int8Array(SLOTS);
  readonly p = new Float32Array(MOVES);
  private readonly rule = new SmartBot({ lead1: "low", lead2: "low" });

  constructor(net: DeepNet, picksCards = true, keep = false) {
    this.net = net;
    this.picksCards = picksCards;
    this.recall = new Recall(net, keep);
  }

  reset(): void {
    this.recall.reset();
  }

  /** Reads the position and writes the policy to `p`; returns how many moves there are. */
  think(obs: Observation): number {
    const { x, mask, slots } = this;
    read(obs, x, mask, slots);
    maskLosingFolds(obs, mask);
    if (!this.picksCards && (mask[0] || mask[1] || mask[2])) {
      const rank = RANK[this.rule.cardFor(obs)];
      for (let s = 0; s < SLOTS; s++) if (mask[s] && RANK[slots[s]] !== rank) mask[s] = 0;
    }
    this.recall.see(obs);
    this.recall.write(x);
    this.net.forward(x, this.recall.context, mask, this.p);
    let n = 0;
    for (let a = 0; a < MOVES; a++) n += mask[a];
    return n;
  }

  best(): number {
    let best = 0;
    for (let a = 1; a < MOVES; a++) if (this.p[a] > this.p[best]) best = a;
    return best;
  }

  act(obs: Observation): number {
    this.think(obs);
    return actionOf(obs, this.best(), this.slots);
  }
}

export function shapeOf(params: Params): Shape {
  return {
    hidden: Number(params.hidden ?? 128),
    history: String(params.history ?? "stats") as HistoryKind,
  };
}

register("deep", (params) => {
  const shape = shapeOf(params);
  const net = params.weights ? DeepNet.parse(shape, String(params.weights)) : new DeepNet(shape);
  return new DeepBot(net, Number(params.cards ?? 1) === 1);
});
