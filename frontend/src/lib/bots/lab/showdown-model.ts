/**
 * Supervised: how much do the rival's cantos and habits tell about the hidden cards, beyond
 * the pure-statistics tables? Records the champion's decision states against the pool, labels
 * each with whether its cards would win the mano from there (a cards-only showdown with the
 * real hidden cards), and fits logistic regressions: on the table chance alone, and on every
 * rl input (the table chance, the cantos so far, the memory). The drop in log-loss is the
 * information a learned (Bayesian) reading of the rival adds.
 */

import { build } from "../bots/index.ts";
import { Observation, observe } from "../bots/obs.ts";
import { features, FEATURES, MACROS, Memory, MEMORY } from "../bots/rl.ts";
import { SmartBot } from "../bots/smart.ts";
import { resolve } from "./catalog.ts";
import { Duel, NOBODY, PLAYING } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";

const names = (
  process.argv[2] ??
  "odds2-pool-1,smart-tuned-1,caller,sheriff,mentiroso,envidioso,prolijo,ahorrativo,random,maniac,scorekeeper,mirror"
).split(",");
const partidos = Number(process.argv[3] ?? 400);
const rng = new Rng(11);
const obs = new Observation();
const me = build(resolve("rl-maniac2-mem"));
const cards = new SmartBot({
  envido_sing_threshold: 99,
  truco_sing_threshold: 99,
  bluff: 0,
  lead1: "low",
});
const sd = new Duel();
const X: Float32Array[] = [];
const Y: number[] = [];
const B: number[] = [];
for (const name of names) {
  const opp = build(resolve(name));
  for (let g = 0; g < partidos; g++) {
    const mem = new Memory();
    me.reset?.();
    opp.reset?.();
    const p = new Partido(30, g & 1);
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) {
        const seat = d.toAct;
        const o = observe(d, seat, obs);
        if (seat === 0) {
          const x = new Float32Array(FEATURES + MEMORY);
          const mask = new Uint8Array(MACROS);
          features(o, x, mask);
          mem.see(o);
          mem.write(x, FEATURES);
          const s = sd.copyFrom(d);
          s.envidoPending = s.trucoPending = NOBODY;
          s.phase = PLAYING;
          s.target = 999;
          const so = new Observation();
          while (!s.finished) s.apply(cards.cardFor(observe(s, s.toAct, so)));
          X.push(x);
          Y.push(s.winner === 0 ? 1 : 0);
          B.push(x[3]);
        }
        d.apply((seat === 0 ? me : opp).act(o, rng));
      }
      p.close();
    }
  }
}
const n = X.length;
const split = Math.floor(n * 0.8);
const logit = (p: number) => Math.log(Math.max(p, 1e-4) / Math.max(1 - p, 1e-4));
/** Logistic regression by full-batch Adam on the given columns. */
function train(cols: (x: Float32Array, i: number) => number[], dim: number): number {
  const w = new Float64Array(dim + 1);
  const m = new Float64Array(dim + 1);
  const v = new Float64Array(dim + 1);
  const rows = X.map((x, i) => cols(x, i));
  for (let t = 1; t <= 400; t++) {
    const g = new Float64Array(dim + 1);
    for (let i = 0; i < split; i++) {
      const r = rows[i];
      let z = w[dim];
      for (let j = 0; j < dim; j++) z += w[j] * r[j];
      const e = 1 / (1 + Math.exp(-z)) - Y[i];
      for (let j = 0; j < dim; j++) g[j] += e * r[j];
      g[dim] += e;
    }
    for (let j = 0; j <= dim; j++) {
      const gj = g[j] / split;
      m[j] = 0.9 * m[j] + 0.1 * gj;
      v[j] = 0.999 * v[j] + 0.001 * gj * gj;
      w[j] -= (0.05 * (m[j] / (1 - 0.9 ** t))) / (Math.sqrt(v[j] / (1 - 0.999 ** t)) + 1e-8);
    }
  }
  let loss = 0;
  for (let i = split; i < n; i++) {
    const r = rows[i];
    let z = w[dim];
    for (let j = 0; j < dim; j++) z += w[j] * r[j];
    const p = Math.min(1 - 1e-6, Math.max(1e-6, 1 / (1 + Math.exp(-z))));
    loss -= Y[i] ? Math.log(p) : Math.log(1 - p);
  }
  return loss / (n - split);
}
let base = 0;
for (let i = split; i < n; i++) base -= Y[i] ? Math.log(0.5) : Math.log(0.5);
const mean = Y.slice(0, split).reduce((a, b) => a + b, 0) / split;
let prior = 0;
for (let i = split; i < n; i++) prior -= Y[i] ? Math.log(mean) : Math.log(1 - mean);
const tableOnly = train((_, i) => [logit(B[i])], 1);
const noMemory = train(
  (x, i) => [logit(B[i]), ...Array.from(x.subarray(0, FEATURES))],
  FEATURES + 1,
);
const all = train((x, i) => [logit(B[i]), ...Array.from(x)], FEATURES + MEMORY + 1);
console.log(`${n} states (${split} train). Log-loss on held-out states (nats):`);
console.log(`| Model | Log-loss |`);
console.log(`| --- | --- |`);
console.log(`| coin flip | ${(base / (n - split)).toFixed(4)} |`);
console.log(`| base rate | ${(prior / (n - split)).toFixed(4)} |`);
console.log(`| table chance (random play), calibrated | ${tableOnly.toFixed(4)} |`);
console.log(`| + this mano's cantos, score, rondas (rl inputs) | ${noMemory.toFixed(4)} |`);
console.log(`| + rival memory | ${all.toFixed(4)} |`);
