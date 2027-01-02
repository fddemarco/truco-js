/**
 * The team bots the host's browser plays, the champions' nets included: `teamChampions.json`
 * has one per format and kind, put there by `pnpm lab team promote`, and `teamNets.json` the
 * former ones on offer (`TEAM_NETS`), put there by `pnpm lab team offer`. Apart from `teams.ts`, so the setup
 * page doesn't load the weights.
 */
import { buildTeam, type TeamBot, type TeamSpec } from "./bots/team.ts";
import "./bots/teambeginner.ts";
import "./bots/teamdeep.ts";
import { LEVELS } from "./levels.ts";
import { championLevel, isShared, teamNet } from "./teamCatalog.ts";
import data from "./teamChampions.json" with { type: "json" };
import offered from "./teamNets.json" with { type: "json" };

/** By table size, and by kind: the ones that see their whole team's cards end in `-shared`. */
type Format = "pairs" | "full_table" | "pairs-shared" | "full_table-shared";
const NETS = data as Record<Format, { bot: string; spec: TeamSpec }>;

const OFFERED = offered as Record<string, Record<"pairs" | "full_table", { spec: TeamSpec }>>;

/** `spec` as `key` calls it: at a level of `levels.ts` if it names one. */
function atLevel(spec: TeamSpec, key: string, level?: string): TeamSpec | null {
  if (!level) return { ...spec, name: key };
  if (!LEVELS[level]) return null;
  return { family: "team-beginner", name: key, params: { ...spec.params, ...LEVELS[level] } };
}

/** The champion of a table of `players` at a level (`team:champion~10`), or null if `key`
 * isn't one. */
export function championSpec(key: string, players: number): TeamSpec | null {
  if (!championLevel(key)) return null;
  const format = players === 4 ? "pairs" : "full_table";
  const { spec } = NETS[isShared(key) ? (`${format}-shared` as const) : format];
  return atLevel(spec, key, key.split("~")[1]);
}

/** Any trained net on offer: the champion, or one of `TEAM_NETS`. */
export function netSpec(key: string, players: number): TeamSpec | null {
  const named = teamNet(key);
  if (!named) return championSpec(key, players);
  const { spec } = OFFERED[named.net.key][players === 4 ? "pairs" : "full_table"];
  return atLevel(spec, key, named.level);
}

export function buildNet(key: string, players: number): TeamBot | null {
  const spec = netSpec(key, players);
  return spec && buildTeam(spec);
}

export function buildChampion(key: string, players: number): TeamBot | null {
  return championLevel(key) ? buildNet(key, players) : null;
}
