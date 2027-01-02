/**
 * Card art in static/ (imported with `pnpm import-art`; suit icons from `pnpm gen-cards`). Suits match the backend's `Suit` values.
 */

// Relative, not $lib: plain Node (`pnpm import-art`) imports this module.
import { artUrl } from "./art.ts";
export type Suit = "sword" | "club" | "coin" | "cup";

export const SUITS: Suit[] = ["sword", "club", "coin", "cup"];
/** Every number with art: the full 48-card Spanish deck. */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export const CARD_BACK = artUrl("/cards/back.webp");
export const JOKERS = [artUrl("/cards/joker-1.webp"), artUrl("/cards/joker-2.webp")] as const;

/** The suits' names, in each language: "espadas", "swords". */
const SUIT_LABELS: Record<Suit, { es: string; en: string }> = {
  sword: { es: "espadas", en: "swords" },
  club: { es: "bastos", en: "clubs" },
  coin: { es: "oros", en: "coins" },
  cup: { es: "copas", en: "cups" },
};

export function cardSrc(number: number, suit: Suit): string {
  return artUrl(`/cards/${number}-${suit}.webp`);
}

export function suitSrc(suit: Suit): string {
  return `/suits/${suit}.svg`;
}

const SPECIAL_RANKS: Record<string, number> = {
  "1-sword": 14,
  "1-club": 13,
  "7-sword": 12,
  "7-coin": 11,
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

/** Truco hierarchy (Annex A): 14 = 1 of swords … 1 = any 4. Matches the backend's `rank`. */
export function trucoRank(number: number, suit: string): number {
  return SPECIAL_RANKS[`${number}-${suit}`] ?? RANK_BY_NUMBER[number] ?? 0;
}

/** The cards of a hand that make its tally (11.1): the best two of a suit, or the best one alone. */
export function tallyCards<C extends { number: number; suit: string }>(hand: C[]): C[] {
  const worth = (c: C) => (c.number <= 7 ? c.number : 0);
  const best = [...hand].sort((a, b) => worth(b) - worth(a));
  const pairs = best.flatMap((a, i) =>
    best.slice(i + 1).flatMap((b) => (a.suit === b.suit ? [[a, b]] : [])),
  );
  const total = (cards: C[]) => cards.reduce((sum, c) => sum + worth(c), 0);
  return pairs.sort((a, b) => total(b) - total(a))[0] ?? best.slice(0, 1);
}

/** "1 de espadas", "1 of swords". `$lib/cardText` says it in the player's language. */
export function cardLabel(number: number, suit: Suit, locale: "es" | "en"): string {
  return `${number} ${locale === "es" ? "de" : "of"} ${suitLabel(suit, locale)}`;
}

export const suitLabel = (suit: Suit, locale: "es" | "en"): string => SUIT_LABELS[suit][locale];
