/**
 * Escoba de 15's rules in a few lines, for the lessons to work their answers out
 * (docs/reglamento-escoba-15.md; the engine, `backend/app/escoba/`, is the referee).
 */
import type { Card } from "$lib/learn/course";

/** What a card is worth toward 15: its number, sota 8, caballo 9, rey 10 (E1.2). */
export const value = (c: Card) => (c.number <= 7 ? c.number : c.number - 2);

export const sum = (cards: Card[]) => cards.reduce((n, c) => n + value(c), 0);

export const same = (a: Card, b: Card) => a.number === b.number && a.suit === b.suit;

/** Same cards, in any order. */
export const sameSet = (a: Card[], b: Card[]) =>
  a.length === b.length && a.every((x) => b.some((y) => same(x, y)));

/** Every set of table cards `card` makes 15 with (E5.2); none: it stays on the table. */
export function captures(card: Card, table: Card[]): Card[][] {
  const out: Card[][] = [];
  for (let mask = 1; mask < 1 << table.length; mask++) {
    const take = table.filter((_, i) => mask & (1 << i));
    if (sum(take) + value(card) === 15) out.push(take);
  }
  return out;
}

/** Whether `card` takes every card on the table: an escoba (E6.1). */
export const sweeps = (card: Card, table: Card[]) =>
  table.length > 0 && captures(card, table).some((take) => take.length === table.length);

/** Whether a single card can sweep a table summing `total`: a card is worth 1 to 10. */
export const sweepable = (total: number) => total >= 5 && total <= 14;

const SETENTA: Record<number, number> = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12 };

/** The setenta of some cards: the best card of each suit, summed; null without all four (E8.4). */
export function setenta(cards: Card[]): number | null {
  let total = 0;
  for (const suit of ["oro", "copa", "espada", "basto"]) {
    const best = Math.max(
      0,
      ...cards.filter((c) => c.suit === suit).map((c) => SETENTA[c.number] ?? 10),
    );
    if (!best) return null;
    total += best;
  }
  return total;
}

/** Who wins a point compared by `a` and `b` (higher wins; a tie, nobody: E8.6). */
export function better(a: number | null, b: number | null): "you" | "rival" | "nobody" {
  const x = a ?? -1;
  const y = b ?? -1;
  return x === y ? "nobody" : x > y ? "you" : "rival";
}
