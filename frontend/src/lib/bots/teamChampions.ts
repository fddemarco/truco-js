/**
 * The team bots the host's browser plays, the champions' nets included: `teamChampions.json`
 * has one per format, put there by `pnpm lab team promote`. Apart from `teams.ts`, so the setup
 * page doesn't load the weights.
 */
import { buildTeam, type TeamBot, type TeamSpec } from "./bots/team.ts";
import "./bots/teamdeep.ts";
import { championLevel } from "./teamCatalog.ts";
import data from "./teamChampions.json" with { type: "json" };

type Format = "parejas" | "redonda";
const NETS = data as Record<Format, { bot: string; spec: TeamSpec }>;

/** The champion of a table of `players` at a level (`team:champion~10`), or null if `key`
 * isn't one. */
export function championSpec(key: string, players: number): TeamSpec | null {
  const level = championLevel(key);
  if (!level) return null;
  const { spec } = NETS[players === 4 ? "parejas" : "redonda"];
  return { ...spec, name: key, params: { ...spec.params, epsilon: level.epsilon } };
}

export function buildChampion(key: string, players: number): TeamBot | null {
  const spec = championSpec(key, players);
  return spec && buildTeam(spec);
}
