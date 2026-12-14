/**
 * The Nash equilibrium of the meta-game between bots: a symmetric zero-sum game where picking
 * bot i against bot j pays i's partido win rate minus 1/2 (from the Elo round robin). Solved by
 * regret matching; the average strategy converges to an equilibrium. Training against the Nash
 * mixture (PSRO) puts weight on the bots that matter at equilibrium, not on every bot equally.
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Ratings } from "./ratings.ts";

const NOTEBOOK = fileURLToPath(new URL("../notebook/", import.meta.url));

/** The equilibrium mixture of the symmetric game with payoff `a[i][j]` to the row player. */
export function solve(a: number[][], iterations = 20_000): number[] {
  const n = a.length;
  const regret = new Float64Array(n);
  const sum = new Float64Array(n);
  const s = new Float64Array(n).fill(1 / n);
  for (let t = 0; t < iterations; t++) {
    // Value of each pure strategy against the current mix.
    const u = new Float64Array(n);
    let v = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) u[i] += a[i][j] * s[j];
      v += s[i] * u[i];
    }
    let pos = 0;
    for (let i = 0; i < n; i++) {
      regret[i] = Math.max(0, regret[i] + u[i] - v); // regret matching+
      pos += regret[i];
    }
    for (let i = 0; i < n; i++) s[i] = pos > 0 ? regret[i] / pos : 1 / n;
    // Linear averaging: later strategies count more.
    for (let i = 0; i < n; i++) sum[i] += (t + 1) * s[i];
  }
  const z = sum.reduce((x, y) => x + y, 0);
  return Array.from(sum, (x) => x / z);
}

/** The Nash mixture over `names` from `notebook/<file>.json`, a round robin (bots missing there
 * get 0). */
export function nashWeights(names: string[], file = "ratings"): number[] {
  const r: Ratings = JSON.parse(readFileSync(`${NOTEBOOK}${file}.json`, "utf8"));
  const idx = names.map((n) => r.bots.findIndex((b) => b.name === n));
  const known = idx.filter((i) => i >= 0);
  const a = known.map((i) =>
    known.map((j) => (i === j || !r.games[i][j] ? 0 : r.wins[i][j] / r.games[i][j] - 0.5)),
  );
  const mix = solve(a);
  return idx.map((i) => (i < 0 ? 0 : mix[known.indexOf(i)]));
}
