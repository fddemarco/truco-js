/**
 * The levels under a bot: what each one forgets and gets wrong (`bots/beginner.ts`, and
 * `bots/teambeginner.ts` with partners), never moves at random
 * (docs/adr/2026-12-28-weaker-bots-forget-and-misjudge.md).
 */
import type { Params } from "./bots/bot.ts";

const ALL = "rival+score+played+said";
/** It chooses among what it likes, and a move it likes a thousand times less is out. */
const UNSURE = { loose: 12, floor: 0.001 };

/** The champion's, by the number in its key (`deep-32-long~25`), from the strongest. The numbers
 * are names: they are in the games being played. */
export const LEVELS: Record<string, Params> = {
  /** Plays without looking at the score. */
  5: { forget: "score" },
  /** Plays each mano by its cards alone. */
  10: { forget: ALL },
  /** And doubts, takes half of its cards for others, and counts its envido a little off. */
  25: { forget: ALL, ...UNSURE, misjudge: 0.5, miscount: 4 },
  /** And hardly knows the order of the cards, or how the envido is counted. */
  50: { forget: ALL, ...UNSURE, misjudge: 1, miscount: 20 },
};

/** The level of any other bot (`mentiroso~50`): the chance, in percent, that it takes each of its
 * cards for another. Its rules can't forget. */
export const misjudging = (percent: number): Params => ({
  misjudge: percent / 100,
  miscount: 4,
});
