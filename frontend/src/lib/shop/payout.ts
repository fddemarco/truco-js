/**
 * What a finished game pays, in fósforos. How each game says who won, and how long it was, is in
 * its own `payout.ts`: a game the app has needs one (docs/adding-a-game.md).
 */
import { byGame } from "$lib/byGame";
import type { TableView } from "$lib/table/types";
import { earn, purse } from "./purse.svelte";

export const WIN = 30;
/** Finishing a game, won or not, is what pays: leaving one early pays nothing. */
export const PLAYED = 10;
/** On top, for the first win of the day in each game. */
export const FIRST_WIN = 20;

export interface GamePayout<V extends TableView = TableView> {
  /** Whether the game was won from this seat, once it is over. */
  won: (view: V, seat: number) => boolean;
  /** How long it was: 1 is the game as it is usually played, and half of it pays half. */
  length: (view: V) => number;
}

export const PAYOUTS = byGame(
  import.meta.glob<GamePayout<any>>(["../*/payout.ts", "!./payout.ts"], {
    eager: true,
    import: "default",
  }),
);

/** The day where the player is. */
export const dayOf = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");

/**
 * Pay for the game on the table if it has just finished. `mySeats` are the ones played from this
 * device, and `mates` those of them that are one person's: a device shared by several people
 * always wins and always loses, so it pays for having played.
 */
export function payFor(
  view: TableView,
  mySeats: readonly number[],
  mates: readonly number[],
  now = new Date(),
): void {
  const payout = PAYOUTS[view.game];
  if (!payout || !mySeats.length || view.ended || !(view.result || view.finished)) return;
  const shared = mySeats.length > 1 && mates.length < mySeats.length;
  const won = !shared && payout.won(view, mySeats[0]);
  const today = dayOf(now);
  const first = won && purse.won[view.game] !== today;
  const fosforos = Math.max(1, Math.round((won ? WIN : PLAYED) * payout.length(view)));
  earn(view.game, view.id, fosforos + (first ? FIRST_WIN : 0), won ? today : undefined);
}
