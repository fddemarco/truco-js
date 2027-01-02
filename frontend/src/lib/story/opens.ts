/**
 * What the story opens in Match local: a bot can be played once the player beat a rival who plays
 * like it, or won the league (docs/ui-decisions/2026-12-28-the-story-comes-first.md). Where the
 * story is off, everything is open.
 */
import { CHARACTER_NAMES } from "$lib/avatar/names";
import { ratedBot, ROSTER } from "$lib/bots/roster";
import { championLevel, loadTeamBots, TEAM_CORES } from "$lib/bots/teams";
import type { BotCard } from "$lib/components/BotGrid.svelte";
import { flags } from "$lib/flags";
import { t } from "$lib/i18n.svelte";
import { comicsLeft, story, tierOf } from "./story.svelte";
import { TIER_IDS, TIERS, type Rival, type TierId } from "./tiers";

/** From the first day: any card at random, and what Rock's other pupil plays like, for whoever
 * waits for a league to start. */
const FREE = ["random", "envido-lover"];

/** The styles that no rival has, each with the rival who opens it. */
const EXTRA: Record<string, string> = {
  caller: "sparkle",
  tidy: "quarry",
  cautious: "minstrel",
  thrifty: "scout",
  // The former champions of the tables with partners, in the last league.
  classic: "mystic",
  brawler: "calculator",
  "falta-lover": "volt",
};

/** `bluffer~50` plays like `bluffer`; the champion's own levels are bots by themselves. */
const styleOf = (bot: string): string => ratedBot(bot)?.key ?? bot.replace(/~\d+$/, "");

/** Every rival who opens each style, in the order of the story. */
const KEEPERS = new Map<string, { tier: TierId; id: string }[]>();
for (const tier of TIER_IDS)
  for (const { id, bot } of TIERS[tier].rivals)
    for (const style of [
      styleOf(bot),
      ...Object.keys(EXTRA).filter((extra) => EXTRA[extra] === id),
    ])
      KEEPERS.set(style, [...(KEEPERS.get(style) ?? []), { tier, id }]);

/** The style of a choice of the bots' menu ($lib/setup/bots), whatever the table's size. */
function styleIn(choice: string): string {
  const level = championLevel(choice);
  if (level) return ROSTER.find((bot) => bot.title === level.title)!.key;
  const saved = /^teamsaved:(.+)$/.exec(choice);
  if (saved) return loadTeamBots().find((bot) => bot.id === saved[1])?.core ?? "";
  return choice.replace(/^\w+:/, "").replace(/@.*$/, "");
}

const beat = ({ tier, id }: { tier: TierId; id: string }): boolean =>
  story().won.includes(tier) || story().bested.includes(id);

/** Who the player has to beat to play against a bot; null if it is open. */
export function keeperOf(choice: string): Rival | null {
  const style = styleIn(choice);
  const keepers = KEEPERS.get(style);
  if (!flags.story || FREE.includes(style) || !keepers || keepers.some(beat)) return null;
  const { tier, id } = keepers[0];
  return tierOf(tier).rivals.find((rival) => rival.id === id) ?? null;
}

/** The same bots, each one still shut saying who opens it. */
export const withLocks = (bots: BotCard[]): BotCard[] =>
  bots.map((bot) => {
    const keeper = keeperOf(bot.value);
    return keeper
      ? { ...bot, locked: t("setup.lockedBot", { name: CHARACTER_NAMES[keeper.character] }) }
      : bot;
  });

/** Where a shut bot is in the story: the next one to open comes first. */
export function turnOf(choice: string): number {
  const keeper = KEEPERS.get(styleIn(choice))?.[0];
  if (!keeper) return 0;
  const { tier, id } = keeper;
  return TIER_IDS.indexOf(tier) * 100 + TIERS[tier].rivals.findIndex((rival) => rival.id === id);
}

/** Whether every style of a team bot is open, for whoever builds one. */
export const everyStyleOpen = (): boolean =>
  TEAM_CORES.every(({ key }) => !keeperOf(`team:${key}@alone`));

/** The bots that beating a rival opens, the first time. */
export const openedBy = (id: string): string[] =>
  ROSTER.filter(
    ({ key }) => !FREE.includes(key) && KEEPERS.get(key)?.some((keeper) => keeper.id === id),
  ).map(({ key }) => key);

/** Match local opens after the first league's comics and Rock's lesson, played or skipped. */
export const localIsOpen = (): boolean =>
  !flags.story || (!!story().hero && !comicsLeft(TIER_IDS[0]));
