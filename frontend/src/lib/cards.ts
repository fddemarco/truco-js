/**
 * Card art in static/ (imported with `pnpm import-art`; suit icons from `pnpm gen-cards`). Suits match the backend's `Suit` values.
 * Card names are game terms, so they stay in Spanish in every locale.
 */

// Relative, not $lib: plain Node (`pnpm import-art`) imports this module.
import { artUrl } from "./art.ts";
export type Suit = "espada" | "basto" | "oro" | "copa";

export const SUITS: Suit[] = ["espada", "basto", "oro", "copa"];
/** Every number with art: the full 48-card Spanish deck. */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export const CARD_BACK = artUrl("/cards/dorso.webp");
export const COMODINES = [
  artUrl("/cards/comodin-1.webp"),
  artUrl("/cards/comodin-2.webp"),
] as const;

const PLURAL: Record<Suit, string> = {
  espada: "espadas",
  basto: "bastos",
  oro: "oros",
  copa: "copas",
};

export function cardSrc(number: number, suit: Suit): string {
  return artUrl(`/cards/${number}-${suit}.webp`);
}

export function suitSrc(suit: Suit): string {
  return `/suits/${suit}.svg`;
}

const SPECIAL_RANKS: Record<string, number> = {
  "1-espada": 14,
  "1-basto": 13,
  "7-espada": 12,
  "7-oro": 11,
};
const RANK_BY_NUMBER: Record<number, number> = {
  3: 10,
  2: 9,
  1: 8,
  12: 7,
  11: 6,
  10: 5,
  7: 4,
  6: 3,
  5: 2,
  4: 1,
};

/** Truco hierarchy (Anexo A): 14 = 1 de espadas … 1 = any 4. Matches the backend's `rank`. */
export function trucoRank(number: number, suit: string): number {
  return SPECIAL_RANKS[`${number}-${suit}`] ?? RANK_BY_NUMBER[number] ?? 0;
}

/** The cards of a hand that make its tanto (11.1): the best two of a suit, or the best one alone. */
export function tantoCards<C extends { number: number; suit: string }>(hand: C[]): C[] {
  const worth = (c: C) => (c.number <= 7 ? c.number : 0);
  const best = [...hand].sort((a, b) => worth(b) - worth(a));
  const pairs = best.flatMap((a, i) =>
    best.slice(i + 1).flatMap((b) => (a.suit === b.suit ? [[a, b]] : [])),
  );
  const total = (cards: C[]) => cards.reduce((sum, c) => sum + worth(c), 0);
  return pairs.sort((a, b) => total(b) - total(a))[0] ?? best.slice(0, 1);
}

/** "1 de espadas", "12 de copas". */
export function cardName(number: number, suit: Suit): string {
  return `${number} de ${PLURAL[suit]}`;
}
