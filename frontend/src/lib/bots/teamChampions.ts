/**
 * The team bots the host's browser plays, the champions' nets included: `teamChampions.json`
 * has one per format and kind, put there by `pnpm lab team promote`. Apart from `teams.ts`, so the setup
 * page doesn't load the weights.
 */
import { buildTeam, type TeamBot, type TeamSpec } from "./bots/team.ts";
import "./bots/teambeginner.ts";
import "./bots/teamdeep.ts";
import { LEVELS } from "./levels.ts";
import { championLevel, isShared } from "./teamCatalog.ts";
import data from "./teamChampions.json" with { type: "json" };

/** By table size, and by kind: the ones that see their whole team's cards end in `-shared`. */
type Format = "parejas" | "redonda" | "parejas-shared" | "redonda-shared";
const NETS = data as Record<Format, { bot: string; spec: TeamSpec }>;

/** The champion of a table of `players` at a level (`team:champion~10`), or null if `key`
 * isn't one. */
export function championSpec(key: string, players: number): TeamSpec | null {
  if (!championLevel(key)) return null;
  const format = players === 4 ? "parejas" : "redonda";
  const { spec } = NETS[isShared(key) ? (`${format}-shared` as const) : format];
  const level = key.split("~")[1];
  if (!level) return { ...spec, name: key };
  return { family: "team-beginner", name: key, params: { ...spec.params, ...LEVELS[level] } };
}

export function buildChampion(key: string, players: number): TeamBot | null {
  const spec = championSpec(key, players);
  return spec && buildTeam(spec);
}
