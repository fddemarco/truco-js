/**
 * Tuning by the cross-entropy method: sample params from a distribution, score every sample
 * on the same fixed units (shared seeds, so samples differ only by their params), refit the
 * distribution to the best quarter, repeat. Tuning overfits its seeds, so the best configs
 * are then replayed against the untuned bot on a fresh seed (`evaluate`), and only that
 * replay counts.
 *
 * A space file (`notebook/spaces/<name>.json`) names the bot and the params to tune:
 *   { "bot": {"family": "threshold", "params": {...}},
 *     "params": { "bluff": {"min": 0, "max": 1}, "truco_sing_threshold": {"min": 1, "max": 14, "int": true},
 *                 "card_order": {"choices": ["strongest_first", "cheapest_winner"]} } }
 */

import type { BotSpec, Params } from "../bots/bot.ts";
import { Rng } from "../sim/rng.ts";
import type { Metric } from "./play.ts";
import type { Pool } from "./pool.ts";
import { estimate, meanOf } from "./stats.ts";
import type { Task } from "./worker.ts";

export type Range = { min: number; max: number; int?: boolean };
export type Choice = { choices: (string | number | null)[] };
export type Space = { bot: BotSpec; params: Record<string, Range | Choice> };

export type TuneOptions = {
  space: Space;
  pool: BotSpec[];
  metric: Metric;
  seed: number;
  target: number;
  units: number;
  population: number;
  generations: number;
};

export type Trial = { params: Params; score: number; ci: number };

type Dist = Record<string, { mean: number; sd: number } | { p: number[] }>;

export async function tune(
  o: TuneOptions,
  pool: Pool,
  onGeneration?: (g: number, best: Trial) => void,
): Promise<Trial[]> {
  const rng = new Rng(o.seed ^ 0x5eed);
  const dist: Dist = {};
  for (const [k, r] of Object.entries(o.space.params)) {
    dist[k] =
      "choices" in r
        ? { p: r.choices.map(() => 1 / r.choices.length) }
        : { mean: (r.min + r.max) / 2, sd: (r.max - r.min) / 2 };
  }
  const trials: Trial[] = [];
  for (let g = 0; g < o.generations; g++) {
    const samples = Array.from({ length: o.population }, () => sample(o.space, dist, rng));
    const scored = await score(o, samples, pool);
    trials.push(...scored);
    const elite = [...scored]
      .sort((a, b) => b.score - a.score)
      .slice(0, Math.max(2, o.population >> 2));
    refit(o.space, dist, elite);
    onGeneration?.(g, [...trials].sort((a, b) => b.score - a.score)[0]);
  }
  return dedupe(trials.sort((a, b) => b.score - a.score));
}

function sample(space: Space, dist: Dist, rng: Rng): Params {
  const out: Params = {};
  for (const [k, r] of Object.entries(space.params)) {
    const d = dist[k];
    if ("choices" in r && "p" in d) {
      let x = rng.next();
      let i = 0;
      while (i < d.p.length - 1 && x >= d.p[i]) x -= d.p[i++];
      out[k] = r.choices[i];
    } else if (!("choices" in r) && "mean" in d) {
      // Box-Muller, clamped to the range.
      const z = Math.sqrt(-2 * Math.log(1 - rng.next())) * Math.cos(2 * Math.PI * rng.next());
      const v = Math.min(r.max, Math.max(r.min, d.mean + d.sd * z));
      out[k] = r.int ? Math.round(v) : Number(v.toFixed(3));
    }
  }
  return out;
}

function refit(space: Space, dist: Dist, elite: Trial[]): void {
  for (const [k, r] of Object.entries(space.params)) {
    const d = dist[k];
    const xs = elite.map((t) => t.params[k]);
    if ("choices" in r && "p" in d) {
      // Smoothed, so a choice never dies out entirely.
      d.p = r.choices.map(
        (c, i) => 0.7 * (xs.filter((x) => x === c).length / xs.length) + 0.3 * d.p[i],
      );
    } else if (!("choices" in r) && "mean" in d) {
      const nums = xs as number[];
      const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
      const sd = Math.sqrt(nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length);
      d.mean = 0.7 * mean + 0.3 * d.mean;
      d.sd = Math.max(0.7 * sd + 0.3 * d.sd, (r.max - r.min) * 0.02, r.int ? 0.5 : 0);
    }
  }
}

async function score(o: TuneOptions, samples: Params[], pool: Pool): Promise<Trial[]> {
  const tasks: Task[] = [];
  for (const params of samples) {
    const me = { ...o.space.bot, params: { ...o.space.bot.params, ...params } };
    for (const opp of o.pool) {
      tasks.push({
        metric: o.metric,
        seed: o.seed,
        from: 0,
        to: o.units,
        target: o.target,
        me,
        opp,
      });
    }
  }
  const results = await pool.run(tasks);
  return samples.map((params, i) => {
    const e = estimate(
      meanOf(results.slice(i * o.pool.length, (i + 1) * o.pool.length).map((r) => r.values)),
    );
    return { params, score: e.mean, ci: e.ci };
  });
}

function dedupe(trials: Trial[]): Trial[] {
  const seen = new Set<string>();
  return trials.filter((t) => {
    const key = JSON.stringify(t.params);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
