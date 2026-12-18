/**
 * Evolution strategies (OpenAI-ES, antithetic) on an `rl` net's weights: the fitness is what
 * we care about, partidos won by the greedy policy against a pool, so no reward shaping and no
 * sampling policy. Each generation perturbs the weights by +/- sigma * eps for `pairs` random
 * directions; both sides of a pair play the same deals (common random numbers), so their
 * difference is paired, and the step follows the fitness differences, rank-normalized.
 */

import type { BotSpec } from "../bots/bot.ts";
import { Net } from "../bots/rl.ts";
import { Rng } from "../sim/rng.ts";
import type { Pool } from "@juegos/lab/pool";
import type { Task } from "@juegos/lab/runner";

export type EsOptions = {
  pairs: number;
  sigma: number;
  lr: number;
  units: number; // duplicate partido pairs per opponent per candidate
  pool: BotSpec[];
  seed: number;
};

function spec(net: Net): BotSpec {
  return { family: "rl", params: { hidden: net.hidden, weights: net.toString() } };
}

/** Mean partido score (-1..1 per unit) of each net against the pool, on one seed. */
async function fitness(nets: Net[], o: EsOptions, seed: number, workers: Pool): Promise<number[]> {
  const tasks: Task[] = [];
  const where: number[] = [];
  nets.forEach((net, i) => {
    const me = spec(net);
    for (const opp of o.pool) {
      tasks.push({ metric: "partido", seed, from: 0, to: o.units, target: 30, me, opp });
      where.push(i);
    }
  });
  const results = await workers.run(tasks);
  const sum = new Array(nets.length).fill(0);
  results.forEach((r, t) => {
    for (const v of r.values) sum[where[t]] += v;
  });
  return sum.map((s) => s / (o.units * o.pool.length));
}

/** One generation; returns the new center and its pairs' mean fitness. */
export async function generation(
  center: Net,
  o: EsOptions,
  gen: number,
  workers: Pool,
): Promise<{ net: Net; mean: number }> {
  const rng = new Rng(o.seed * 1000 + gen);
  const n = center.w.length;
  const eps: Float32Array[] = [];
  const nets: Net[] = [];
  for (let k = 0; k < o.pairs; k++) {
    const e = new Float32Array(n);
    for (let i = 0; i < n; i += 2) {
      // Box-Muller: two normals per draw.
      const u = Math.max(rng.next(), 1e-12);
      const v = rng.next();
      const r = Math.sqrt(-2 * Math.log(u));
      e[i] = r * Math.cos(2 * Math.PI * v);
      if (i + 1 < n) e[i + 1] = r * Math.sin(2 * Math.PI * v);
    }
    eps.push(e);
    for (const sign of [1, -1]) {
      const w = Float32Array.from(center.w);
      for (let i = 0; i < n; i++) w[i] += sign * o.sigma * e[i];
      nets.push(new Net(center.hidden, w, center.inputs));
    }
  }
  const f = await fitness(nets, o, o.seed * 7919 + gen, workers);
  // Rank-normalize the 2 * pairs fitnesses to [-0.5, 0.5].
  const order = f.map((_, i) => i).sort((a, b) => f[a] - f[b]);
  const rank = new Array(f.length);
  order.forEach((i, r) => (rank[i] = r / (f.length - 1) - 0.5));
  const w = Float32Array.from(center.w);
  for (let k = 0; k < o.pairs; k++) {
    const d = rank[2 * k] - rank[2 * k + 1];
    for (let i = 0; i < n; i++) w[i] += (o.lr / (o.pairs * o.sigma)) * d * eps[k][i];
  }
  return {
    net: new Net(center.hidden, w, center.inputs),
    mean: f.reduce((a, b) => a + b, 0) / f.length,
  };
}
