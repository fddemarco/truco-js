/** The achievements of every game that has them (its `achievements.ts`), and counting a finished
 * game towards them. */
import { byGame } from "$lib/byGame";
import { flags } from "$lib/flags";
import { log } from "$lib/log";
import { giveGifts } from "$lib/shop/purse.svelte";
import { loadAssisted, loadHostedBots } from "$lib/table/storage";
import type { TableView } from "$lib/table/types";
import { book, reachedIn, write, type Book } from "./book.svelte";
import { levelKey, prizeOf, reached, type Achievement, type GameAchievements } from "./levels";
import { sync } from "./play";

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

/** Pay every level reached and not paid yet: those from before there was a shop too. */
const payLevels = (): void =>
  giveGifts(levelsReached().map((key) => [`achievement.${key}`, PRIZES.get(key) ?? 0]));

const counting = new Set<string>();

/**
 * Count the game on the table if it has just finished, once. It has to be one person's own: a
 * device shared by several people always wins, and with the champion's help the merit is its.
 * `mySeats` are the seats played from this device, and `mates` those of them that are one person's.
 * Where there is a shop, the levels it reaches pay their fósforos.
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
  if (counting.has(id) || reachedIn(id) || loadAssisted(id) !== null) return;
  counting.add(id);
  try {
    const bots = Object.fromEntries(
      Object.entries(loadHostedBots(id)).map(([seat, bot]) => [seat, bot.name]),
    );
    write(game, id, await its.deeds(view, { seats: mySeats, bots }), levelsReached);
    if (flags.shop) payLevels();
    if (reachedIn(id)?.length) void sync(levelsReached());
  } catch (error) {
    log.warn("achievements.count_failed", { game_id: id, error: String(error) });
  } finally {
    counting.delete(id);
  }
}
