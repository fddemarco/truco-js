/** The Spanish deck of 40 cards and truco's hierarchy (rulebook 5.1, Annex A). */
import { shuffle, type Rng } from "../../local/game/luck.ts";

export const SUITS = ["sword", "club", "coin", "cup"] as const;
export type Suit = (typeof SUITS)[number];
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;

export interface Card {
  readonly number: number;
  readonly suit: Suit;
}

// Annex A: higher is stronger, and cards of the same rank tie.
const SPECIAL: Record<string, number> = {
  "1 sword": 14,
  "1 club": 13,
  "7 sword": 12,
  "7 coin": 11,
};
const BY_NUMBER: Record<number, number> = {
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

/** Truco's hierarchy (Annex A), from 14, the 1 of swords, to 1, any 4. */
export const rank = (c: Card): number => SPECIAL[`${c.number} ${c.suit}`] ?? BY_NUMBER[c.number];
/** 1 to 7 count their number, and the figures nothing (11.1). */
export const envidoValue = (c: Card): number => (c.number >= 10 ? 0 : c.number);
export const sameCard = (a: Card, b: Card): boolean => a.number === b.number && a.suit === b.suit;
export const has = (cards: readonly Card[], card: Card): boolean =>
  cards.some((c) => sameCard(c, card));
export const bestRank = (cards: readonly Card[]): number => Math.max(0, ...cards.map(rank));
export const cardName = (c: Card): string => `${c.number} of ${c.suit}s`;

export const DECK: readonly Card[] = SUITS.flatMap((suit) =>
  NUMBERS.map((number) => ({ number, suit })),
);
export const shuffledDeck = (rng: Rng): Card[] => shuffle(rng, [...DECK]);

/** A card's number in the bots' sims (`lib/bots/sim/cards.ts`): its place in the deck. */
export const cardId = (card: Card): number => DECK.findIndex((c) => sameCard(c, card));
