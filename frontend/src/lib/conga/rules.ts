/**
 * Conga's melds and cuts for the lessons to work their answers out
 * (docs/rulebook-conga.md, the 40-card deck): chinchón's (`$lib/chinchon/rules`) with the
 * ace of coins as the joker.
 */
import { meldsOf } from "$lib/chinchon/rules";
import type { Card } from "$lib/learn/course";

export { cutScore } from "$lib/chinchon/rules";

/** The ace of coins is the joker (K1.1). */
export const isJoker = (c: Card) => c.number === 1 && c.suit === "coin";

export const {
  points,
  total,
  isGroup,
  isRun,
  isMeld,
  isChinchon: isConga, // (K7.3)
  arrange,
  cutWith,
} = meldsOf({ joker: isJoker, jokerPoints: 25, numbers: [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] });
