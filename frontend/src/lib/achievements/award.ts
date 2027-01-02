/** The achievements of every game that has them (its `achievements.ts`), and counting a finished
 * game towards them. */
import { byGame } from "$lib/byGame";
import { flags } from "$lib/flags";
import { log } from "$lib/log";
import { giveGifts, purse } from "$lib/shop/purse.svelte";
import { loadHostedBots } from "$lib/table/storage";
import type { TableView } from "$lib/table/types";
import { book, reachedIn, write, type Book } from "./book.svelte";
import {
  levelKey,
  prizeOf,
  reached,
  type Achievement,
  type Deed,
  type GameAchievements,
} from "./levels";
import { sync } from "./play";
import { unlocked } from "./notices.svelte";

export const ACHIEVEMENTS = byGame(
  import.meta.glob<GameAchievements<any>>("../*/achievements.ts", {
    eager: true,
    import: "default",
  }),
);

/** How much there is of an achievement. */
export const countOf = (
  game: string,
  { id, lowestOf }: Achievement,
  counts: Book["counts"] = book.counts,
): number => Math.min(...(lowestOf ?? [id]).map((each) => counts[`${game}.${each}`] ?? 0));

/** Every level reached, by its `levelKey`. */
export const levelsReached = (counts: Book["counts"] = book.counts): string[] =>
  Object.entries(ACHIEVEMENTS).flatMap(([game, { list }]) =>
    list.flatMap((each) =>
      each.levels
        .slice(0, reached(each, countOf(game, each, counts)))
        .map((level) => levelKey(game, each, level)),
    ),
  );

/** What each level pays, by its `levelKey`. */
const PRIZES: ReadonlyMap<string, number> = new Map(
  Object.entries(ACHIEVEMENTS).flatMap(([game, { list }]) =>
    list.flatMap((each) =>
      each.levels.map((level) => [levelKey(game, each, level), prizeOf(level)] as const),
    ),
  ),
);
/** What these levels pay, all together. */
export const prizesOf = (levels: readonly string[]): number =>
  levels.reduce((sum, key) => sum + (PRIZES.get(key) ?? 0), 0);

/** In the purse's gifts, a level whose matchsticks were collected. */
const giftOf = (key: string): string => `achievement.${key}`;

/** The levels of an achievement whose matchsticks wait to be collected. None where there is no shop. */
export const uncollected = (game: string, each: Achievement): string[] =>
  flags.shop
    ? each.levels
        .slice(0, reached(each, countOf(game, each)))
        .map((level) => levelKey(game, each, level))
        .filter((key) => !purse.gifts.includes(giftOf(key)))
    : [];

/** Whether any of a game's achievements has matchsticks waiting, for the button that leads to them. */
export const isWaiting = (game: string): boolean =>
  !!ACHIEVEMENTS[game]?.list.some((each) => uncollected(game, each).length);

/** Collect what an achievement's levels pay, each once ever. */
export const collect = (game: string, each: Achievement): void =>
  giveGifts(uncollected(game, each).map((key) => [giftOf(key), PRIZES.get(key) ?? 0]));

/** Say at the top of the window which achievements were won; of two levels at once, the best. */
const announce = (game: string, won: readonly string[]): void =>
  unlocked.add(
    ACHIEVEMENTS[game].list.flatMap((achievement) => {
      const level = achievement.levels.findLast((l) =>
        won.includes(levelKey(game, achievement, l)),
      );
      return level ? [{ game, achievement, level }] : [];
    }),
  );

const counting = new Set<string>();

async function count(game: string, id: string, deeds: () => Deed[] | Promise<Deed[]>) {
  if (counting.has(id) || reachedIn(id)) return;
  counting.add(id);
  try {
    write(game, id, await deeds(), levelsReached);
    const won = reachedIn(id) ?? [];
    if (won.length) void sync(levelsReached()).then((told) => told || announce(game, won));
  } catch (error) {
    log.warn("achievements.count_failed", { game_id: id, error: String(error) });
  } finally {
    counting.delete(id);
  }
}

/**
 * Count the game on the table if it has just finished, once. It has to be one person's own: a
 * device shared by several people always wins.
 * `mySeats` are the seats played from this device, and `mates` those of them that are one person's.
 * The levels it reaches are announced: by Google Play to whoever is signed in there, else by us.
 * Their matchsticks wait in the achievements' page (`collect`).
 */
export async function awardFor(
  view: TableView,
  mySeats: readonly number[],
  mates: readonly number[],
): Promise<void> {
  const { id, game } = view;
  const its = ACHIEVEMENTS[game];
  if (!its || !mySeats.length || view.ended || !(view.result || view.finished)) return;
  if (mySeats.length > 1 && mates.length < mySeats.length) return;
  await count(game, id, () => {
    const bots = Object.fromEntries(
      Object.entries(loadHostedBots(id)).map(([seat, bot]) => [seat, bot.name]),
    );
    return its.deeds(view, { seats: mySeats, bots });
  });
}

/** The same for a one-player game (docs/adr/0013), which has no table: `over` is the game as it
 * ended, and `id` tells it from every other. */
export const awardSolo = (game: string, id: string, over: unknown): Promise<void> =>
  count(game, id, () => ACHIEVEMENTS[game]?.deeds(over, { seats: [0], bots: {} }) ?? []);
