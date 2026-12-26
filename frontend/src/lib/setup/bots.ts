/**
 * The bots a table can seat, as the setup screens show and send them. A choice is a string:
 * "rated:<roster key>" (one against one), "team:champion" (or a level of it),
 * "team:<core>@<layer>" or "teamsaved:<builder id>" (with partners), or "preset:<key>" (the server's own).
 */
import type { BotPreset, Marker, SeatSetup } from "$lib/api/client";
import { CHAMPION, ROSTER } from "$lib/bots/roster";
import {
  championLevel,
  coreMarker,
  TEAM_CHAMPION,
  TEAM_CORES,
  TEAM_LAYERS,
  teamChampion,
  teamFormat,
  teamKey,
  teamPicks,
  teamRating,
  type SavedTeamBot,
} from "$lib/bots/teams";
import type { BotCard, BotGroup } from "$lib/components/BotGrid.svelte";
import { t, type Locale } from "$lib/i18n.svelte";
import type { Size } from "./setup";

/** What the choices are read against: the bots built in this browser and the server's presets. */
export interface BotSources {
  size: Size;
  locale: Locale;
  saved: readonly SavedTeamBot[];
  presets: readonly BotPreset[];
}

/** The strongest bot of a table size: what every bot seat starts with. */
export function championOf(size: Size): string {
  return size === 2 ? `rated:${CHAMPION.key}` : teamChampion();
}

function teamCard(key: string, src: BotSources): BotCard | null {
  const elo = teamRating(key, teamFormat(src.size))?.elo;
  const level = championLevel(key);
  if (level) {
    const { label, marker } = TEAM_CHAMPION;
    const sub = level.label[src.locale];
    return { value: key, name: label[src.locale], sub, elo, marker: marker as Marker };
  }
  const m = /^team:(.+)@(.+)$/.exec(key);
  if (!m) return null;
  const core = TEAM_CORES.find((c) => c.key === m[1]);
  const layer = TEAM_LAYERS.find((l) => l.key === m[2]);
  if (!core || !layer) return null;
  return {
    value: key,
    name: core.label[src.locale],
    sub: layer.label[src.locale],
    elo,
    marker: coreMarker(core.key) as Marker | null,
  };
}

/** The bot a choice names at this table size, or null if it can't sit there (any more). */
export function botCard(value: string, src: BotSources): BotCard | null {
  const id = value.slice(value.indexOf(":") + 1);
  if (value.startsWith("preset:")) {
    const preset = src.presets.find((p) => p.key === id);
    return preset ? { value, name: preset.name } : null;
  }
  if (value.startsWith("rated:")) {
    const bot = src.size === 2 && ROSTER.find((b) => b.key === id);
    if (!bot) return null;
    const { elo, marker } = bot;
    return { value, name: bot.label[src.locale], sub: bot.level?.[src.locale], elo, marker };
  }
  if (src.size === 2) return null;
  if (value.startsWith("team:")) return teamCard(value, src);
  const saved = src.saved.find((b) => b.id === id);
  const card = saved && teamCard(teamKey(saved.core, saved.layer), src);
  if (!saved || !card) return null;
  const sub = `${card.name} · ${card.sub}`;
  return { ...card, value, name: saved.name, sub, marker: saved.marker ?? card.marker };
}

const byElo = (a: BotCard, b: BotCard) => (b.elo ?? 0) - (a.elo ?? 0);

const cards = (values: string[], src: BotSources): BotCard[] =>
  values.flatMap((v) => botCard(v, src) ?? []);

/** The few bots the menu offers first, strongest first: the champion's levels and the strongest
 * others (with partners, the best bot of each of the strongest styles). */
export function shortlist(src: BotSources, count = 6): BotCard[] {
  if (src.size === 2) {
    const levels = ROSTER.filter((b) => b.level);
    const others = ROSTER.filter((b) => !b.level).slice(0, count - levels.length);
    const offered = ROSTER.filter((b) => levels.includes(b) || others.includes(b));
    return cards(
      offered.map((b) => `rated:${b.key}`),
      src,
    );
  }
  const styles = new Map<string, string>(); // a style's best: picks come strongest first
  for (const { key } of teamPicks(teamFormat(src.size))) {
    const style = key.split("@")[0];
    if (!championLevel(key) && !styles.has(style)) styles.set(style, key);
  }
  const levels = TEAM_CHAMPION.levels.map((l) => l.key);
  const others = [...styles.values()].slice(0, count - levels.length);
  return cards([...levels, ...others], src).sort(byElo);
}

const TIERS = ["high", "medium", "low"] as const;

/** Every bot of this table size, in groups by title; `chosen` is listed even if it isn't one
 * of the picks. */
export function botGroups(src: BotSources, chosen: string): BotGroup[] {
  const values = new Map<string, (typeof TIERS)[number]>();
  if (src.size === 2) for (const b of ROSTER) values.set(`rated:${b.key}`, b.tier);
  else {
    for (const p of teamPicks(teamFormat(src.size))) values.set(p.key, p.rated.tier);
    const rated = teamRating(chosen, teamFormat(src.size));
    if (rated) values.set(chosen, rated.tier);
  }
  const saved = src.saved.map((b) => `teamsaved:${b.id}`);
  return [
    { title: t("play.teamBotsSaved"), tone: "plain" as const, bots: cards(saved, src).sort(byElo) },
    ...TIERS.map((tier) => ({
      title: t(`play.tierTitle.${tier}`),
      tone: tier,
      bots: cards(
        [...values].flatMap(([v, x]) => (x === tier ? [v] : [])),
        src,
      ).sort(byElo),
    })),
    {
      title: t("play.serverBots"),
      tone: "plain" as const,
      bots: src.presets.map((p) => ({ value: `preset:${p.key}`, name: p.name })),
    },
  ].filter((g) => g.bots.length);
}

/** The seat a choice makes, for the create request. A choice that can't sit here any more
 * plays as the table's champion. */
export function botSeat(
  value: string,
  src: BotSources,
): Pick<SeatSetup, "kind" | "bot_preset" | "client_bot" | "marker"> {
  const id = value.slice(value.indexOf(":") + 1);
  if (value.startsWith("preset:")) return { kind: "bot", bot_preset: id, client_bot: null };
  const card = botCard(value, src);
  if (!card) return botSeat(championOf(src.size), src);
  const saved = src.saved.find((b) => value === `teamsaved:${b.id}`);
  const client_bot = saved
    ? teamKey(saved.core, saved.layer)
    : value.startsWith("rated:")
      ? id
      : value;
  return { kind: "client_bot", bot_preset: null, client_bot, marker: card.marker ?? null };
}
