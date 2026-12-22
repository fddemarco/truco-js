/**
 * Conga's juegos and cuts for the lessons to work their answers out
 * (docs/reglamento-conga.md, the 40-card deck): chinchón's (`$lib/chinchon/rules`) with the
 * as de oros as the comodín.
 */
import { juegos } from "$lib/chinchon/rules";
import type { Card } from "$lib/learn/course";

export { cutScore } from "$lib/chinchon/rules";

/** The as de oros is the comodín (K1.1). */
export const isComodin = (c: Card) => c.number === 1 && c.suit === "oro";

export const {
  points,
  total,
  isPierna,
  isEscalera,
  isMeld,
  isChinchon: isConga, // (K7.3)
  arrange,
  cutWith,
} = juegos({ joker: isComodin, jokerPoints: 25, numbers: [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] });
