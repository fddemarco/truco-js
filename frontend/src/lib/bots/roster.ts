/**
 * The client-side bots offered one against one, with their Elo from the bot
 * lab's round robin (strict pica-pica). `roster.json` holds each one's spec, rating and tier; `pnpm lab roster`
 * rewrites it from notebook/ratings.json (after `pnpm lab elo`). The champion's levels
 * (`levels.ts`) are the difficulties of one style of play.
 */
import { LEVELS, misjudging } from "./levels.ts";
import { LESSON_BOT } from "./rockLesson.ts";
import data from "./roster.json" with { type: "json" };
import type { BotSpec } from "./bots/bot.ts";
import type { Marker } from "$lib/api/client";
import type { Tier } from "@games/lab/elo";
import { TITLES, type Title } from "./titles.ts";

export type Label = { es: string; en: string };

/** Which rated bots the table offers, with a label and the marker it wears (its picture). */
export const PICKS: { key: string; marker: Marker; label: Label; title?: Title }[] = [
  {
    key: "deep-32-long",
    marker: "crown",
    label: TITLES.world,
    title: "world",
  },
  {
    key: "deep-32-long~10",
    marker: "crown",
    label: TITLES.national,
    title: "national",
  },
  {
    key: "deep-32-long~25",
    marker: "crown",
    label: TITLES.provincial,
    title: "provincial",
  },
  {
    key: "deep-32-long~50",
    marker: "crown",
    label: TITLES.neighborhood,
    title: "neighborhood",
  },
  { key: "odds2-pool-1", marker: "diamond", label: { es: "Calculador", en: "Calculator" } },
  { key: "scorekeeper", marker: "bell", label: { es: "Contador", en: "Scorekeeper" } },
  { key: "comeback", marker: "anchor", label: { es: "Remador", en: "Comeback" } },
  { key: "greedy", marker: "flame", label: { es: "Codicioso", en: "Greedy" } },
  { key: "fox", marker: "spade", label: { es: "Zorro", en: "Fox" } },
  { key: "weathervane-2", marker: "flag", label: { es: "Veleta", en: "Weathervane" } },
  { key: "mirror", marker: "eye", label: { es: "Espejo", en: "Mirror" } },
  { key: "sheriff", marker: "shield", label: { es: "Sheriff", en: "Sheriff" } },
  { key: "bluffer", marker: "moon", label: { es: "Mentiroso", en: "Bluffer" } },
  { key: "maniac", marker: "bolt", label: { es: "Maníaco", en: "Maniac" } },
  { key: "envido-lover", marker: "heart", label: { es: "Envidioso", en: "Envido lover" } },
  { key: "random", marker: "clover", label: { es: "Al azar", en: "Random" } },
];

export type RatedBot = {
  key: string;
  marker: Marker;
  label: Label;
  /** A level of the champion: which champion it is. */
  title?: Title;
  elo: number;
  tier: Tier;
  spec: BotSpec;
};

type Entry = { elo: number; tier: Tier; spec: BotSpec };

const ENTRIES = data as Record<string, Entry>;

/** A level names the bot it is a level of (`of`), whose weights are in the file once. */
function whole(spec: BotSpec): BotSpec {
  const { of, ...params } = spec.params ?? {};
  if (of === undefined) return spec;
  return { ...spec, params: { ...params, base: JSON.stringify(ENTRIES[String(of)].spec) } };
}

/** The offered bots that have a rating, strongest first. */
export const ROSTER: RatedBot[] = PICKS.flatMap((p) => {
  const e = ENTRIES[p.key];
  return e ? [{ ...p, ...e, spec: whole(e.spec) }] : [];
}).sort((a, b) => b.elo - a.elo);

/** The champion: the strongest rated bot. */
export const CHAMPION: RatedBot = ROSTER[0];

/** Former champions' keys, each to the bot that took its place at the table, so a game a
 * browser hosted against one keeps playing after a promotion. */
const RETIRED: Record<string, string> = {
  "rl-falta-lover-clutch": "deep-32-long",
  "rl-falta-lover-clutch~10": "deep-32-long~10",
  "rl-falta-lover-clutch~25": "deep-32-long~25",
  "rl-falta-lover-clutch~50": "deep-32-long~50",
  "rl-straight-2-clutch": "deep-32-long",
  "rl-straight-2-clutch~10": "deep-32-long~10",
  "rl-straight-2-clutch~25": "deep-32-long~25",
  "rl-straight-2-clutch~50": "deep-32-long~50",
  "rl-maniac2-mem": "deep-32-long",
  "rl-maniac2-mem~10": "deep-32-long~10",
  "rl-maniac2-mem~25": "deep-32-long~25",
  "rl-maniac2-mem~50": "deep-32-long~50",
};

/** The rated bot a seat's `client_bot` names, a retired champion's key included. */
export function ratedBot(key: string): RatedBot | undefined {
  const name = RETIRED[key] ?? key;
  return ROSTER.find((r) => r.key === name);
}

/** What plays a `client_bot` key: a rated bot, or a level of one that isn't rated
 * (`bluffer~50`), for the rivals in between ($lib/story), or Rock when he teaches. */
export function botSpec(key: string): BotSpec | undefined {
  const rated = ratedBot(key);
  if (rated) return rated.spec;
  if (key === LESSON_BOT) return { family: "lesson", name: key };
  const [, of, level] = /^(.+)~(\d{1,2})$/.exec(key) ?? [];
  const base = of ? ratedBot(of) : undefined;
  if (!base) return undefined;
  const mistakes = (base.title && LEVELS[level]) || misjudging(Number(level));
  const params = { base: JSON.stringify(base.spec), ...mistakes };
  return { family: "beginner", name: key, params };
}
