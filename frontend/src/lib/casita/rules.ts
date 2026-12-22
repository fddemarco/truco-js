/**
 * Casita robada's rules in a few lines, for the lessons to work their answers out
 * (docs/reglamento-casita-robada.md; the engine, `backend/app/casita/`, is the referee).
 */
import type { Card } from "$lib/learn/course";

/** Two cards match by their number alone (R1.2). */
export const matches = (a: Card, b: Card) => a.number === b.number;

/** The table cards `card` takes (R4.1). */
export const takes = (card: Card, table: readonly Card[]) => table.filter((c) => matches(c, card));

/** What each thing a card can do gains over a rival: a stolen casita is theirs no more. */
export const gain = {
  levantar: (card: Card, table: readonly Card[]) => {
    const n = takes(card, table).length;
    return n ? n + 1 : 0;
  },
  robar: (card: Card, top: Card, cards: number) => (matches(card, top) ? 2 * cards + 1 : 0),
  agregar: (card: Card, top: Card) => (matches(card, top) ? 1 : 0),
};

/** How many cards of a number haven't been seen yet, of its four. */
export const unseen = (card: Card, seen: readonly Card[]) => 4 - takes(card, seen).length;
