/**
 * Elo ratings (`./elo.ts`) from a round robin: every pair of bots plays `units` duplicate
 * units on the worker pool, on a metric of kind `win`. A unit worth v (from -1 to +1) counts
 * as (v + 1) / 2 of its games won.
 */

import { expected, fit, tierOf, type Rated } from "./elo.ts";
import type { Spec } from "./game.ts";
import type { Pool } from "./pool.ts";
import type { Task } from "./runner.ts";

export type Ratings = {
  meta: { units: number; seed: number; target: number; seconds: number };
  bots: (Rated & { tier: string; spec: Spec })[];
  /** wins[i][j]: games bots[i] won against bots[j]. */
  wins: number[][];
  games: number[][];
};

export type RoundRobinOptions = {
  metric: string;
  units: number;
  seed: number;
  target: number;
  /** Fewer units for pairs with a slow bot (by name). */
  slow?: string[];
  slowUnits?: number;
};

export async function roundRobin(bots: Spec[], o: RoundRobinOptions, pool: Pool): Promise<Ratings> {
  const game = pool.game;
  if (game.metrics[o.metric]?.kind !== "win") throw new Error(`${o.metric} is not a win metric`);
  const start = performance.now();
  const names = bots.map((b) => game.name(b));
  const n = bots.length;
  const wins = bots.map(() => new Array(n).fill(0));
  const games = bots.map(() => new Array(n).fill(0));
  const tasks: Task[] = [];
  const where: [number, number][] = [];
  const slow = o.slow ?? [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const u =
        slow.includes(names[i]) || slow.includes(names[j]) ? (o.slowUnits ?? o.units) : o.units;
      const chunk = Math.max(50, Math.ceil(u / pool.size));
      for (let from = 0; from < u; from += chunk) {
        tasks.push({
          metric: o.metric,
          seed: o.seed,
          from,
          to: Math.min(u, from + chunk),
          target: o.target,
          me: bots[i],
          opp: bots[j],
        });
        where.push([i, j]);
      }
    }
  }
  const results = await pool.run(tasks);
  const r = game.rotations;
  results.forEach((res, t) => {
    const [i, j] = where[t];
    for (const v of res.values) {
      wins[i][j] += ((v + 1) / 2) * r;
      wins[j][i] += ((1 - v) / 2) * r;
      games[i][j] += r;
      games[j][i] += r;
    }
  });
  const rated = fit(names, wins, games);
  const order = rated.map((_, i) => i).sort((a, b) => rated[b].rating - rated[a].rating);
  return {
    meta: {
      units: o.units,
      seed: o.seed,
      target: o.target,
      seconds: (performance.now() - start) / 1000,
    },
    bots: order.map((i) => ({ ...rated[i], tier: tierOf(rated[i].rating), spec: bots[i] })),
    wins: order.map((i) => order.map((j) => wins[i][j])),
    games: order.map((i) => order.map((j) => games[i][j])),
  };
}

/** How well one number per bot explains the matchups, as markdown: Elo assumes A > B > C
 * means A > C, and styles that exploit one another break it. */
export function misfits(r: Ratings): string[] {
  const rows: [number, string][] = [];
  let sum = 0;
  for (let i = 0; i < r.bots.length; i++) {
    for (let j = i + 1; j < r.bots.length; j++) {
      if (!r.games[i][j]) continue;
      const seen = r.wins[i][j] / r.games[i][j];
      const e = expected(r.bots[i].rating, r.bots[j].rating);
      sum += Math.abs(seen - e);
      rows.push([
        Math.abs(seen - e),
        `| ${r.bots[i].name} vs ${r.bots[j].name} | ${(100 * e).toFixed(0)}% | ${(100 * seen).toFixed(0)}% |`,
      ]);
    }
  }
  rows.sort((a, b) => b[0] - a[0]);
  return [
    "## Where Elo misses",
    "",
    `Elo's predicted win rate is off by ${((100 * sum) / rows.length).toFixed(1)} points on average over the ${rows.length} matchups. The worst:`,
    "",
    "| Matchup | Elo predicts | Played |",
    "| --- | --- | --- |",
    ...rows.slice(0, 8).map(([, line]) => line),
    "",
  ];
}

/**
 * The Nash equilibrium of the meta-game between bots: a symmetric zero-sum game where picking
 * bot i against bot j pays i's win rate minus 1/2. Solved by regret matching; the average
 * strategy converges to an equilibrium. Training against the Nash mixture (PSRO) puts weight
 * on the bots that matter at equilibrium, not on every bot equally.
 */
export function nash(a: number[][], iterations = 20_000): number[] {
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

/** The Nash mixture over `names` from a round robin (bots missing there get 0). */
export function nashWeights(r: Ratings, names: string[]): number[] {
  const idx = names.map((n) => r.bots.findIndex((b) => b.name === n));
  const known = idx.filter((i) => i >= 0);
  const a = known.map((i) =>
    known.map((j) => (i === j || !r.games[i][j] ? 0 : r.wins[i][j] / r.games[i][j] - 0.5)),
  );
  const mix = nash(a);
  return idx.map((i) => (i < 0 ? 0 : mix[known.indexOf(i)]));
}
