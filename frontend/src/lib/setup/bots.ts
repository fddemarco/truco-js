/**
 * The bots a table can seat, as the setup screens show and send them. A choice is a string:
 * "rated:<roster key>" (one against one), "team:champion" (or a level of it),
 * "team:<net>" (`TEAM_NETS`), "team:<core>@<layer>" or "teamsaved:<builder id>" (with partners), or "preset:<key>" (the server's own).
 */
import type { BotPreset, Marker, SeatSetup } from "$lib/api/client";
import { CHAMPION, ROSTER } from "$lib/bots/roster";
import {
  championLevel,
  sharedKey,
  coreMarker,
  TEAM_CHAMPION,
  TEAM_CORES,
  TEAM_LAYERS,
  teamBotName,
  teamChampion,
  teamFormat,
  teamKey,
  teamNet,
  teamPicks,
  teamRating,
  type SavedTeamBot,
} from "$lib/bots/teams";
import type { BotCard, BotGroup } from "$lib/components/BotGrid.svelte";
import { TITLES } from "$lib/bots/titles";
import { t, type Locale } from "$lib/i18n.svelte";
import { everyStyleOpen, keeperOf, turnOf, withLocks } from "$lib/story/opens";
import type { BotMenu } from "./game";
import type { Size } from "./setup";

/** What the choices are read against: the bots built in this browser and the server's presets. */
export interface BotSources {
  size: Size;
  locale: Locale;
  saved: readonly SavedTeamBot[];
  presets: readonly BotPreset[];
  /** This player plays their whole team: the champion in front sees its whole team's cards too. */
  wholeTeam?: boolean;
}

/** The strongest bot of a table size: what every bot seat starts with, if it is open. */
export function championOf(size: Size): string {
  return size === 2 ? `rated:${CHAMPION.key}` : teamChampion();
}

function teamCard(key: string, src: BotSources): BotCard | null {
  const level = championLevel(key);
  const plays = src.wholeTeam ? sharedKey(key) : key;
  const elo = teamRating(plays, teamFormat(src.size))?.elo;
  if (level) {
    const name = TITLES[level.title][src.locale];
    return { value: key, name, elo, marker: TEAM_CHAMPION.marker as Marker };
  }
  const net = teamNet(key)?.net;
  if (net) {
    const name = net.label[src.locale];
    return { value: key, name, elo, marker: net.marker as Marker };
  }
  const m = /^team:(.+)@(.+)$/.exec(key);
  if (!m) return null;
  const core = TEAM_CORES.find((c) => c.key === m[1]);
  const layer = TEAM_LAYERS.find((l) => l.key === m[2]);
  if (!core || !layer) return null;
  return {
    value: key,
    name: teamBotName(core.key, layer.key, src.locale),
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
    return { value, name: bot.label[src.locale], elo, marker };
  }
  if (src.size === 2) return null;
  if (value.startsWith("team:")) return teamCard(value, src);
  const saved = src.saved.find((b) => b.id === id);
  const card = saved && teamCard(teamKey(saved.core, saved.layer), src);
  if (!saved || !card) return null;
  return { ...card, value, name: saved.name, sub: card.name, marker: saved.marker ?? card.marker };
}

const byElo = (a: BotCard, b: BotCard) => (b.elo ?? 0) - (a.elo ?? 0);

/** Whether a choice is a level of the champion, one against one or with partners. */
const isChampion = ({ value }: BotCard): boolean =>
  !!championLevel(value) || ROSTER.some((b) => b.title && value === `rated:${b.key}`);

/** The champions first, then the rest; each from the strongest. */
const championsFirst = (a: BotCard, b: BotCard) =>
  Number(isChampion(b)) - Number(isChampion(a)) || byElo(a, b);

const cards = (values: string[], src: BotSources): BotCard[] =>
  values.flatMap((v) => botCard(v, src) ?? []);

/** The few bots the menu offers first, strongest first: the champion's levels and the strongest
 * others (with partners, the best bot of each of the strongest styles). */
export function shortlist(src: BotSources, count = 6): BotCard[] {
  if (src.size === 2) {
    const levels = ROSTER.filter((b) => b.title);
    const others = ROSTER.filter((b) => !b.title).slice(0, count - levels.length);
    const offered = ROSTER.filter((b) => levels.includes(b) || others.includes(b));
    return cards(
      offered.map((b) => `rated:${b.key}`),
      src,
    );
  }
  const styles = new Map<string, string>(); // a style's best: picks come strongest first
  for (const { key } of teamPicks(teamFormat(src.size))) {
    const style = key.split("@")[0];
    if (!championLevel(key) && !teamNet(key) && !styles.has(style)) styles.set(style, key);
  }
  const levels = TEAM_CHAMPION.levels.map((l) => l.key);
  const others = [...styles.values()].slice(0, count - levels.length);
  return cards([...levels, ...others], src).sort(byElo);
}

/** What the menu offers in Partida local while the story still has bots shut: the strongest open
 * ones, and the next to open. */
function storyMenu(src: BotSources, all: BotCard[]): { champion: string; short: BotCard[] } {
  const bots = withLocks(all).sort(byElo);
  const open = bots.filter((b) => !b.locked);
  const next = bots.filter((b) => b.locked).sort((a, b) => turnOf(a.value) - turnOf(b.value));
  return {
    champion: open[0]?.value ?? championOf(src.size),
    short: [...open.slice(0, 5), ...next.slice(0, 1)],
  };
}

/** The bots' menu as the story has it so far: `menu` itself once every bot is open. */
export function withStory(menu: BotMenu, src: BotSources): BotMenu {
  const groups = (chosen: string) =>
    menu.groups(chosen).map((g) => ({ ...g, bots: withLocks(g.bots) }));
  const rated = menu.groups("").flatMap((g) => (g.tone === "plain" ? [] : g.bots));
  if (!rated.some((b) => keeperOf(b.value))) return menu;
  return {
    ...menu,
    ...storyMenu(src, rated),
    groups,
    card: (choice) => (keeperOf(choice) ? null : menu.card(choice)),
    builds: menu.builds && everyStyleOpen(),
    dice: menu.dice.filter((choice) => !keeperOf(choice)),
  };
}

const TIERS = ["high", "medium", "low"] as const;

/** Every bot of this table size, in groups by title, the world champion in one of its own; `chosen` is listed even if it isn't one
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
  const champion = championOf(src.size);
  values.delete(champion);
  return [
    {
      title: t("play.tierTitle.champion"),
      tone: "champion" as const,
      bots: cards([champion], src),
    },
    { title: t("play.teamBotsSaved"), tone: "plain" as const, bots: cards(saved, src).sort(byElo) },
    ...TIERS.map((tier) => ({
      title: t(`play.tierTitle.${tier}`),
      tone: tier,
      bots: cards(
        [...values].flatMap(([v, x]) => (x === tier ? [v] : [])),
        src,
      ).sort(championsFirst),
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
      : src.wholeTeam
        ? sharedKey(value)
        : value;
  return { kind: "client_bot", bot_preset: null, client_bot, marker: card.marker ?? null };
}
