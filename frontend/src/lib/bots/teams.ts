/**
 * Team bots at a real table (strict parejas and redonda): a core strategy × a seña layer
 * (`bots/team.ts`), and the bot builder's saved combinations, kept in this browser.
 *
 * Only fair bots are offered: a seat sees its own cards and the señas it noticed, and makes
 * señas at their official meanings (14.4, Anexo C). The lab's oracle and planner see partners'
 * cards, and the coded and clique layers use agreed codes the reglamento forbids (14.3, C.1):
 * they stay in the lab.
 *
 * A seat's bot travels as `team:<core>@<layer>` (the server's `client_bot`), so a game keeps
 * playing even if its saved combination is deleted or expires.
 */
// Light imports only: the play page loads this module (the bots with tables load on demand).
import { PRESETS, STYLES } from "./bots/threshold.ts";
import { buildTeam, type TeamBot, type TeamSpec } from "./bots/team.ts";
import type { Marker } from "$lib/api/client";
import { isMarker } from "$lib/markers";

export type Label = { es: string; en: string };

type Option = { key: string; label: Label; hint: Label };

/** The cores: how a seat plays its own cards and cantos. */
export const TEAM_CORES: Option[] = [
  {
    key: "sheriff",
    label: { es: "Sheriff", en: "Sheriff" },
    hint: {
      es: "Paga para ver y castiga los faroles. El más fuerte.",
      en: "Pays to see and punishes bluffs. The strongest.",
    },
  },
  {
    key: "caller",
    label: { es: "Pagador", en: "Caller" },
    hint: { es: "Casi siempre quiere.", en: "Almost always says quiero." },
  },
  {
    key: "ahorrativo",
    label: { es: "Ahorrativo", en: "Thrifty" },
    hint: {
      es: "Canta con cartas altas y gana con la justa.",
      en: "Sings on strong cards and wins with the cheapest card.",
    },
  },
  {
    key: "prolijo",
    label: { es: "Prolijo", en: "Tidy" },
    hint: { es: "Juego equilibrado.", en: "Balanced play." },
  },
  {
    key: "envidioso",
    label: { es: "Envidioso", en: "Envido lover" },
    hint: { es: "Siempre canta y quiere el envido.", en: "Always sings and wants the envido." },
  },
  {
    key: "mentiroso",
    label: { es: "Mentiroso", en: "Bluffer" },
    hint: { es: "Farolea seguido.", en: "Bluffs often." },
  },
  {
    key: "cauteloso",
    label: { es: "Cauteloso", en: "Cautious" },
    hint: {
      es: "Nunca envido; truco solo con lo mejor.",
      en: "No envido; truco only on the best.",
    },
  },
  {
    key: "random",
    label: { es: "Al azar", en: "Random" },
    hint: { es: "Cualquier jugada legal.", en: "Any legal move." },
  },
];

/** The seña layers: what a seat tells its partners and how it reads them. */
export const TEAM_LAYERS: Option[] = [
  {
    key: "live",
    label: { es: "En vivo", en: "Live" },
    hint: {
      es: "Cada ronda muestra su mejor carta y buen envido; se apoya en lo que muestran los compañeros. El más fuerte.",
      en: "Each ronda shows its best card and buen envido; leans on what partners show. The strongest.",
    },
  },
  {
    key: "lean",
    label: { es: "Socio que se apoya", en: "Leaning partner" },
    hint: {
      es: "Como Socio, y juega bajo si un compañero que juega después mostró una carta ganadora.",
      en: "Like Partner, and plays low if a partner playing later showed a winning card.",
    },
  },
  {
    key: "socio",
    label: { es: "Socio", en: "Partner" },
    hint: {
      es: "Muestra su mejor carta una vez por mano, lee a sus compañeros y las señas rivales que ve.",
      en: "Shows its best card once a mano, reads its partners and the rivals' señas it sees.",
    },
  },
  {
    key: "liar",
    label: { es: "Socio mentiroso", en: "Lying partner" },
    hint: {
      es: "Con mano floja a veces muestra una brava que no tiene: engaña a rivales y compañeros.",
      en: "With a weak hand it sometimes shows a brava it lacks: fools rivals and partners.",
    },
  },
  {
    key: "mute",
    label: { es: "Callado", en: "Quiet" },
    hint: { es: "Lee señas pero no hace ninguna.", en: "Reads señas but makes none." },
  },
  {
    key: "alone",
    label: { es: "Sin señas", en: "No señas" },
    hint: {
      es: "Ni hace ni lee señas: juega solo.",
      en: "Neither makes nor reads señas: plays alone.",
    },
  },
];

export const DEFAULT_CORE = "sheriff";
export const DEFAULT_LAYER = "live";

const STYLE_PARAMS = new Map([...PRESETS, ...STYLES].map((b) => [b.name, b.params ?? {}]));

/** The `client_bot` name of a combination. */
export function teamKey(core: string, layer: string): string {
  return `team:${core}@${layer}`;
}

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
