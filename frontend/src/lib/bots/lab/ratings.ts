/**
 * Rates bots by Elo (`../elo.ts`) from a round robin: every pair plays `units` duplicate
 * partido pairs (each deal twice, seats swapped) on the worker pool. Writes
 * `notebook/ratings.json` and the table in `notebook/ratings.md`.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { BotSpec } from "../bots/bot.ts";
import { expected, fit, tierOf, type Rated } from "../elo.ts";
import { nameOf, resolve } from "./catalog.ts";
import type { Pool } from "./pool.ts";
import type { Task } from "./worker.ts";

const NOTEBOOK = fileURLToPath(new URL("../notebook/", import.meta.url));

/** A bot at a noise level: plays a random legal move with chance `epsilon`. */
export function noisy(name: string, epsilon: number): BotSpec {
  const base = resolve(name);
  return {
    family: "noisy",
    name: `${name}~${Math.round(epsilon * 100)}`,
    params: { base: JSON.stringify(base), epsilon },
  };
}

/** Everyone the ratings cover: baselines, the styles, the lab's milestones and noise levels. */
export function roster(): BotSpec[] {
  const named = [
    "random",
    "prolijo",
    "envidioso",
    "cauteloso",
    "mentiroso",
    "ahorrativo",
    "caller",
    "sheriff",
    "maniac",
    "pasivo",
    "scorekeeper",
    "mirror",
    "trampero",
    "calculista",
    "shover",
    "camaleon",
    "threshold-tuned-1",
    "smart-tuned-1",
    "odds-tuned-1",
    "odds2-pool-1",
    "pimc-cards",
    "rl-a2c-ft",
    "rl-partido-nomem",
    "rl-maniac2-mem",
  ].map((n) => {
    if (["maniac", "pasivo", "scorekeeper", "mirror"].includes(n)) return { family: n, name: n };
    return { ...resolve(n), name: n };
  });
  const levels = [0.1, 0.25, 0.5].map((e) => noisy("rl-maniac2-mem", e));
  return [...named, ...levels];
}

export type Ratings = {
  meta: { units: number; seed: number; target: number; seconds: number };
  bots: (Rated & { tier: string; spec: BotSpec })[];
  /** wins[i][j]: partidos bots[i] won against bots[j]. */
  wins: number[][];
  games: number[][];
};

export async function roundRobin(
  bots: BotSpec[],
  units: number,
  seed: number,
  pool: Pool,
  slowUnits = units,
  slow: string[] = ["pimc-cards"],
): Promise<Ratings> {
  const start = performance.now();
  const n = bots.length;
  const wins = bots.map(() => new Array(n).fill(0));
  const games = bots.map(() => new Array(n).fill(0));
  const tasks: Task[] = [];
  const where: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const u =
        slow.includes(nameOf(bots[i])) || slow.includes(nameOf(bots[j])) ? slowUnits : units;
      const chunk = Math.max(50, Math.ceil(u / pool.size));
      for (let from = 0; from < u; from += chunk) {
        tasks.push({
          metric: "partido",
          seed,
          from,
          to: Math.min(u, from + chunk),
          target: 30,
          me: bots[i],
          opp: bots[j],
        });
        where.push([i, j]);
      }
    }
  }
  const results = await pool.run(tasks);
  results.forEach((r, t) => {
    const [i, j] = where[t];
    // A unit is two partidos; its value is (my wins - 1): -1, 0 or +1.
    for (const v of r.values) {
      wins[i][j] += v + 1;
      wins[j][i] += 1 - v;
      games[i][j] += 2;
      games[j][i] += 2;
    }
  });
  const rated = fit(bots.map(nameOf), wins, games);
  const order = rated.map((_, i) => i).sort((a, b) => rated[b].rating - rated[a].rating);
  return {
    meta: { units, seed, target: 30, seconds: (performance.now() - start) / 1000 },
    bots: order.map((i) => ({ ...rated[i], tier: tierOf(rated[i].rating), spec: bots[i] })),
    wins: order.map((i) => order.map((j) => wins[i][j])),
    games: order.map((i) => order.map((j) => games[i][j])),
  };
}

export function write(r: Ratings, name = "ratings"): string {
  writeFileSync(`${NOTEBOOK}${name}.json`, JSON.stringify(r, null, 1) + "\n");
  const lines = [
    "# Bot ratings",
    "",
    `Elo from a round robin of ${r.bots.length} bots: ${r.meta.units.toLocaleString("en")} duplicate partido pairs per matchup (partidos to ${r.meta.target}), seed ${r.meta.seed}, ${r.meta.seconds.toFixed(0)} s. Anchored on random = 1000; tiers: low below 1200, medium below 1450, high from 1450. Rebuild with \`pnpm lab elo\`.`,
    "",
    "| # | Bot | Elo | +/- | Tier | Partidos | Won |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    ...r.bots.map((b, i) => {
      const won = r.wins[i].reduce((a, x) => a + x, 0);
      return `| ${i + 1} | ${b.name} | ${Math.round(b.rating)} | ${Math.round(1.96 * b.error)} | ${b.tier} | ${b.games.toLocaleString("en")} | ${((100 * won) / b.games).toFixed(1)}% |`;
    }),
    "",
    ...misfits(r),
  ];
  const text = lines.join("\n");
  writeFileSync(`${NOTEBOOK}${name}.md`, text);
  return text;
}

/** How well one number per bot explains the matchups: Elo assumes A > B > C means A > C,
 * and styles that exploit one another break it. */
function misfits(r: Ratings): string[] {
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
