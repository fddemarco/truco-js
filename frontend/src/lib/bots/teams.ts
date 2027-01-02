/**
 * Team bots at a real table (2 v 2 and 3 v 3): the champion, a trained net
 * (`teamChampions.ts`), and a core strategy × a signal layer (`bots/team.ts`), with the bot builder's saved combinations, kept in this browser.
 *
 * Only fair bots are offered: a seat sees its own cards and the signals it noticed, and makes
 * signals at their official meanings (14.4, Annex C). The champion against a player who sees a
 * whole team's cards sees its own team's too (`team:shared`, `teamCatalog.ts`). The lab's oracle and planner see partners'
 * cards, and the coded and clique layers use agreed codes the rulebook forbids (14.3, C.1):
 * they stay in the lab.
 *
 * A seat's bot travels as `team:champion`, `team:<net>` (`TEAM_NETS`) or `team:<core>@<layer>` (the server's `client_bot`), so a game keeps
 * playing even if its saved combination is deleted or expires.
 */
// Light imports only: the play page loads this module (the bots with tables load on demand).
import { PRESETS, STYLES } from "./bots/threshold.ts";
import type { BotSpec } from "./bots/bot.ts";
import { buildTeam, type TeamBot, type TeamSpec } from "./bots/team.ts";
import type { Marker } from "$lib/api/client";
import { isMarker } from "$lib/markers";
import type { Tier } from "@games/lab/elo";
import teamRoster from "./teamRoster.json" with { type: "json" };

import { TEAM_CHAMPION, TEAM_CORES, TEAM_LAYERS, TEAM_NET_KEYS, teamKey } from "./teamCatalog.ts";

export * from "./teamCatalog.ts";

const STYLE_PARAMS = new Map([...PRESETS, ...STYLES].map((b) => [b.name, b.params ?? {}]));

/** The spec for a `team:<core>@<layer>` name, or null if it isn't a fair table bot. */
export function teamSpec(key: string): TeamSpec | null {
  const m = /^team:([a-z-]+)@([a-z-]+)$/.exec(key);
  if (!m) return null;
  const [, core, layer] = m;
  if (!TEAM_CORES.some((c) => c.key === core) || !TEAM_LAYERS.some((l) => l.key === layer))
    return null;
  const params =
    core === "random"
      ? { core: "team-random", layer }
      : { core: "team-local", ...STYLE_PARAMS.get(core), layer };
  return { family: "composed", name: `${core}@${layer}`, params };
}

export function buildTeamBot(key: string): TeamBot | null {
  const spec = teamSpec(key);
  return spec ? buildTeam(spec) : null;
}

/** A team bot's own style one against one, for the duels of a pica-pica hand (15.2). */
export function soloSpec(key: string): BotSpec | null {
  const core = teamSpec(key) && /^team:([a-z-]+)@/.exec(key)?.[1];
  if (!core) return null;
  return core === "random"
    ? { family: "random" }
    : { family: "threshold", name: core, params: STYLE_PARAMS.get(core) ?? {} };
}

/** The champion with partners, at any table: its size says which net plays. */
export function teamChampion(): string {
  return TEAM_CHAMPION.levels[0].key;
}

/** The ratings that apply to a table of `players`: 2 v 2 or 3 v 3, with pica-pica or not. */
export function teamFormat(players: number): "pairs" | "full_table" {
  return players === 4 ? "pairs" : "full_table";
}

// --- the bot builder's saved combinations, in this browser ---------------------------------

export type SavedTeamBot = {
  id: string;
  name: string;
  core: string;
  layer: string;
  /** A badge over its picture at the table (`$lib/markers`). */
  marker?: Marker | null;
  at: number;
};

const STORE = "teamBots";
/** A saved combination is forgotten 30 days after it was last saved. */
export const TEAM_BOTS_KEEP_MS = 30 * 24 * 3600 * 1000;

function valid(b: unknown): b is SavedTeamBot {
  if (!b || typeof b !== "object") return false;
  const x = b as Record<string, unknown>;
  return (
    typeof x.id === "string" &&
    typeof x.name === "string" &&
    typeof x.at === "number" &&
    typeof x.core === "string" &&
    typeof x.layer === "string" &&
    (x.marker === undefined || x.marker === null || isMarker(x.marker)) &&
    teamSpec(teamKey(x.core, x.layer)) !== null
  );
}

function write(bots: SavedTeamBot[]): void {
  try {
    if (bots.length) localStorage.setItem(STORE, JSON.stringify(bots));
    else localStorage.removeItem(STORE);
  } catch {
    // Storage unavailable: nothing is kept.
  }
}

/** The saved combinations still within 30 days, newest first; expired ones are dropped. */
export function loadTeamBots(now = Date.now()): SavedTeamBot[] {
  let raw: unknown = [];
  try {
    raw = JSON.parse(localStorage.getItem(STORE) ?? "[]");
  } catch {
    raw = [];
  }
  const all = Array.isArray(raw) ? raw.filter(valid) : [];
  const kept = all.filter((b) => now - b.at < TEAM_BOTS_KEEP_MS && b.at <= now + 60_000);
  if (kept.length !== (Array.isArray(raw) ? raw.length : 0)) write(kept);
  return kept.sort((a, b) => b.at - a.at);
}

/** Saves a combination (a new one without `id`); its 30 days start again. */
export function saveTeamBot(
  bot: { id?: string; name: string; core: string; layer: string; marker?: Marker | null },
  now = Date.now(),
): SavedTeamBot {
  const bots = loadTeamBots(now);
  const saved: SavedTeamBot = {
    id: bot.id ?? `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    name: bot.name.trim().slice(0, 40),
    core: bot.core,
    layer: bot.layer,
    marker: bot.marker ?? null,
    at: now,
  };
  write([saved, ...bots.filter((b) => b.id !== saved.id)]);
  return saved;
}

export function deleteTeamBot(id: string, now = Date.now()): void {
  write(loadTeamBots(now).filter((b) => b.id !== id));
}

/** Days left before a saved combination is forgotten. */
export function daysLeft(bot: SavedTeamBot, now = Date.now()): number {
  return Math.max(0, Math.ceil((bot.at + TEAM_BOTS_KEEP_MS - now) / (24 * 3600 * 1000)));
}

// --- Elo: every combination rated in 2 v 2 and 3 v 3 (`pnpm lab team roster`) --------------

type Rated = { elo: number; error: number; tier: Tier };
const RATINGS = teamRoster as unknown as Record<"pairs" | "full_table", Record<string, Rated>>;

/** A combination's Elo and tier in a team format (anchored on random cards = 1000), if rated. */
export function teamRating(key: string, format: "pairs" | "full_table"): Rated | null {
  return RATINGS[format]?.[key] ?? null;
}

/** The team bots a table offers in its grid: the champion's levels, the other nets and, per style, its strongest signal layer and playing
 * alone; strongest first. */
export function teamPicks(format: "pairs" | "full_table"): { key: string; rated: Rated }[] {
  const picks = TEAM_CORES.flatMap((c) => {
    const layers = TEAM_LAYERS.map((l) => teamKey(c.key, l.key))
      .map((key) => ({ key, rated: teamRating(key, format) }))
      .filter((x): x is { key: string; rated: Rated } => x.rated !== null)
      .sort((a, b) => b.rated.elo - a.rated.elo);
    const alone = layers.find((x) => x.key.endsWith("@alone"));
    return [...new Set([layers[0], alone])].filter((x) => x !== undefined);
  });
  for (const key of [...TEAM_CHAMPION.levels.map((l) => l.key), ...TEAM_NET_KEYS]) {
    const rated = teamRating(key, format);
    if (rated) picks.push({ key, rated });
  }
  return picks.sort((a, b) => b.rated.elo - a.rated.elo);
}
