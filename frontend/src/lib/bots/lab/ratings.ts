/**
 * Rates bots by Elo (`@juegos/lab/ratings`) from a round robin: every pair plays `units` duplicate
 * partido pairs (each deal twice, seats swapped) on the worker pool. Writes
 * `notebook/ratings.json` and the table in `notebook/ratings.md`.
 */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { Pool } from "@juegos/lab/pool";
import { misfits, roundRobin as rate, type Ratings } from "@juegos/lab/ratings";
import type { BotSpec } from "../bots/bot.ts";
import { LEVELS } from "../levels.ts";
import { resolve } from "./catalog.ts";

const NOTEBOOK = fileURLToPath(new URL("../notebook/", import.meta.url));

/** A bot at one of the champion's levels (`levels.ts`). */
function atLevel(name: string, level: string): BotSpec {
  const params = { base: JSON.stringify(resolve(name)), ...LEVELS[level] };
  return { family: "beginner", name: `${name}~${level}`, params };
}

/** Everyone the ratings cover: baselines, the styles, the lab's milestones and the champion's levels. */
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
    "derecho",
    "calentador",
    "remador",
    "codicioso",
    "zorro",
    "faltero",
    "veleta-2",
    "threshold-tuned-1",
    "smart-tuned-1",
    "odds-tuned-1",
    "odds2-pool-1",
    "pimc-cards",
    "rl-a2c-ft",
    "rl-partido-nomem",
    "rl-maniac2-mem",
    "rl-derecho-2-clutch",
    "rl-faltero-clutch",
    "deep-64-gru",
    "deep-32-long",
  ].map((n) => {
    if (["maniac", "pasivo", "scorekeeper", "mirror"].includes(n)) return { family: n, name: n };
    return { ...resolve(n), name: n };
  });
  const levels = Object.keys(LEVELS).map((level) => atLevel("deep-32-long", level));
  return [...named, ...levels];
}

/** A round robin of `bots`: `units` duplicate partido pairs per matchup, partidos to 30
 * (`slowUnits` for pairs with a slow bot). */
export function roundRobin(
  bots: BotSpec[],
  units: number,
  seed: number,
  pool: Pool,
  slowUnits = units,
  slow: string[] = ["pimc-cards"],
): Promise<Ratings> {
  return rate(bots, { metric: "partido", units, seed, target: 30, slow, slowUnits }, pool);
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
