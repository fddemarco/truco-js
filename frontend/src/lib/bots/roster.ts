/**
 * The client-side bots offered at the table (strict pica-pica), with their Elo from the bot
 * lab's round robin. `roster.json` holds each one's spec, rating and tier; `pnpm lab roster`
 * rewrites it from notebook/ratings.json (after `pnpm lab elo`). The champion at four noise
 * levels gives difficulty levels on one style of play.
 */
import data from "./roster.json" with { type: "json" };
import type { BotSpec } from "./bots/bot.ts";
import type { Marker } from "$lib/api/client";
import type { Tier } from "@juegos/lab/elo";

export type Label = { es: string; en: string };

/** Which rated bots the table offers, with a label and the marker it wears (its picture). */
export const PICKS: { key: string; marker: Marker; label: Label; level?: Label }[] = [
  {
    key: "rl-maniac2-mem",
    marker: "corona",
    label: { es: "Campeón", en: "Champion" },
    level: { es: "experto", en: "expert" },
  },
  {
    key: "rl-maniac2-mem~10",
    marker: "corona",
    label: { es: "Campeón", en: "Champion" },
    level: { es: "difícil", en: "hard" },
  },
  {
    key: "rl-maniac2-mem~25",
    marker: "corona",
    label: { es: "Campeón", en: "Champion" },
    level: { es: "medio", en: "medium" },
  },
  {
    key: "rl-maniac2-mem~50",
    marker: "corona",
    label: { es: "Campeón", en: "Champion" },
    level: { es: "fácil", en: "easy" },
  },
  { key: "odds2-pool-1", marker: "diamante", label: { es: "Calculador", en: "Calculator" } },
  { key: "scorekeeper", marker: "campana", label: { es: "Contador", en: "Scorekeeper" } },
  { key: "mirror", marker: "ojo", label: { es: "Espejo", en: "Mirror" } },
  { key: "sheriff", marker: "escudo", label: { es: "Sheriff", en: "Sheriff" } },
  { key: "mentiroso", marker: "luna", label: { es: "Mentiroso", en: "Bluffer" } },
  { key: "maniac", marker: "rayo", label: { es: "Maníaco", en: "Maniac" } },
  { key: "envidioso", marker: "corazon", label: { es: "Envidioso", en: "Envido lover" } },
  { key: "random", marker: "trebol", label: { es: "Al azar", en: "Random" } },
];

export type RatedBot = {
  key: string;
  marker: Marker;
  label: Label;
  level?: Label;
  elo: number;
  tier: Tier;
  spec: BotSpec;
};

type Entry = { elo: number; tier: Tier; spec: BotSpec };

const ENTRIES = data as Record<string, Entry>;

/** The offered bots that have a rating, strongest first. */
export const ROSTER: RatedBot[] = PICKS.flatMap((p) => {
  const e = ENTRIES[p.key];
  return e ? [{ ...p, ...e }] : [];
}).sort((a, b) => b.elo - a.elo);

/** The champion: the strongest rated bot, whose moves assisted mode suggests. */
export const CHAMPION: RatedBot = ROSTER[0];
