/** Bots by name for the lab's command line: the pool's baselines, files and inline specs. */

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { CARACTERES, PRESETS, STYLES, type BotSpec } from "../bots/index.ts";
import * as champions from "./champions.ts";

/**
 * The fixed part of every pool: random moves, the server's presets, and bots that punish
 * what the presets let through (note 0001: the presets fold too often, so a bluffer looks
 * stronger than it is).
 */
export const BASELINES: BotSpec[] = [
  { family: "random", name: "random" },
  ...PRESETS,
  ...STYLES,
  // Styles that exploit the lab's bots (ratings.md: maniac nearly breaks even with odds2-pool-1).
  { family: "maniac", name: "maniac" },
  { family: "scorekeeper", name: "scorekeeper" },
  { family: "mirror", name: "mirror" },
  // Sparring partners whose cantos mean something else (sparring.ts): an inverted singer, an
  // exact late singer, an envido shover, a bot that changes style every few manos, and a
  // human's style (honest envido raises, truco bluffs once a ronda is won; note 0067) and its
  // trap (calentador: low envidos and folds first, then a big tanto waits to raise).
  { family: "trampero", name: "trampero" },
  { family: "calculista", name: "calculista" },
  { family: "shover", name: "shover" },
  { family: "camaleon", name: "camaleon" },
  { family: "derecho", name: "derecho" },
  { family: "derecho", name: "calentador", params: { warm: 4 } },
  // People's habits: more risk when losing near the end, greed with strong hands, traps.
  ...CARACTERES,
  // Falta envido at every chance: what a bot trained against the champion found (note 0090).
  { family: "faltero", name: "faltero" },
];
/** Saved bots: `notebook/bots/<name>.json`, named by their file. */
export const SAVED = fileURLToPath(new URL("../notebook/bots/", import.meta.url));

/** Bots trained only to beat a champion or a candidate, kept as a test (`improve.ts`): a new
 * champion must hold against them. Out of the default pool and never trained against, or they
 * would stop telling anything (note 0096). */
export const EXPLOITERS = [
  "hunter",
  "hunter2",
  "hunter3",
  "hunter-credit-half",
  "hunter-derecho",
  "hunter-faltero-29",
  "hunter-faltero-30",
  "hunter-faltero-clutch-1",
  "hunter-faltero-clutch-2",
  "hunter-improve-1",
  "hunter-improve-2",
  "hunter-magnet",
  "hunter-psro",
  "hunter-replay",
  "hunter-versus",
];

/** The default pool: the baselines, the champion and the hall of fame, each once. */
export function defaultPool(): BotSpec[] {
  const c = champions.read();
  const all = [...BASELINES, { ...c.pica_pica, name: "champion" }, ...c.hall_of_fame];
  const seen = new Set<string>();
  return all.filter((b) => !seen.has(nameOf(b)) && seen.add(nameOf(b)));
}

/**
 * A bot from the command line: a baseline's name (`prolijo`), `champion`, a saved bot's name
 * (`notebook/bots/<name>.json`), a JSON file (`my-bot.json`),
 * inline JSON (`{"family":"threshold","params":{...}}`) or `family:key=value,key=value`.
 */
export function resolve(arg: string): BotSpec {
  const known = BASELINES.find((b) => b.name === arg);
  if (known) return known;
  if (arg === "champion") return { ...champions.read().pica_pica, name: "champion" };
  if (existsSync(`${SAVED}${arg}.json`)) {
    return { name: arg, ...JSON.parse(readFileSync(`${SAVED}${arg}.json`, "utf8")) };
  }
  if (arg.startsWith("{")) return JSON.parse(arg);
  if (arg.endsWith(".json")) return JSON.parse(readFileSync(arg, "utf8"));
  const [family, rest] = arg.split(":", 2);
  const params: Record<string, number | string | null> = {};
  for (const kv of rest ? rest.split(",") : []) {
    const [k, v] = kv.split("=");
    params[k] = v === "null" ? null : Number.isNaN(Number(v)) ? v : Number(v);
  }
  return { family, name: arg, params };
}

export function nameOf(spec: BotSpec): string {
  return spec.name ?? spec.family;
}
