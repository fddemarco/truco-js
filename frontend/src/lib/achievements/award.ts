/** The achievements of every game that has them (its `achievements.ts`), and counting a finished
 * game towards them. */
import { byGame } from "$lib/byGame";
import { log } from "$lib/log";
import { loadAssisted, loadHostedBots } from "$lib/table/storage";
import type { TableView } from "$lib/table/types";
import { book, reachedIn, write, type Book } from "./book.svelte";
import { levelKey, reached, type Achievement, type GameAchievements } from "./levels";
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

const counting = new Set<string>();

/**
 * Count the game on the table if it has just finished, once. It has to be one person's own: a
 * device shared by several people always wins, and with the champion's help the merit is its.
 * `mySeats` and `mates` are as in `payFor` ($lib/shop/payout).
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
    if (reachedIn(id)?.length) void sync(levelsReached());
  } catch (error) {
    log.warn("achievements.count_failed", { game_id: id, error: String(error) });
  } finally {
    counting.delete(id);
  }
}
