/**
 * Which moves earn a word. Each game that takes part scores its own, from 0 to 3, in
 * `lib/<game>/cheers.ts`, and how is up to it: here only the level counts. A game whose rules
 * don't score each play has no such file, and no words.
 */
import type { Beat } from "$lib/table/beats";
import type { TableView } from "$lib/table/types";
import type { Level, Score } from "./words";

/** Whether a seat is this device's or its partner's. */
export type Ours = (seat: number | null | undefined) => boolean;

export interface GameCheers<B extends Beat<any> = Beat> {
  /**
   * How great a move is: 0 shows nothing. Only `ours` are cheered, never a rival's. They have
   * to be unlikely: about 10% of the plays from level 1, 5% from level 2 and 1% at level 3.
   */
  level(beat: B, ours: Ours): Score;
  /** Moves seen happening (dice in the air): the word waits for their end. */
  late?(beat: B): boolean;
}

/** What a move earns at this table, and how long after it shows, in ms. Null: nothing. */
export function cheerFor<B extends Beat<any>>(
  game: GameCheers<B>,
  beat: B,
  mySeats: readonly number[],
): { level: Level; after: number } | null {
  if (!mySeats.length) return null;
  const teamOf = (seat: number): number | null => beat.view.seats[seat]?.team ?? null;
  const ours: Ours = (seat) =>
    seat != null &&
    (mySeats.includes(seat) ||
      (teamOf(seat) !== null && mySeats.some((mine) => teamOf(mine) === teamOf(seat))));
  const level = game.level(beat, ours);
  if (!level) return null;
  return { level, after: game.late?.(beat) ? Math.max(0, beat.ms - beat.think) * 0.8 : 0 };
}
