/** Chinchón's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type ChinchonView = Schemas["ChinchonView"];
export type ChinchonSeatView = Schemas["ChinchonSeatView"];
export type ChinchonStepView = Schemas["ChinchonStepView"];
export type ChinchonMove = Schemas["ChinchonMoveView"];
export type ChinchonCreate = Schemas["ChinchonCreate"];
export type ChinchonLevel = Schemas["ChinchonLevel"];
export type ChinchonEvent = Schemas["EventView"];
export type HandResult = Schemas["HandResultView"];
export type SeatHand = Schemas["SeatHandView"];

/** A card, or a comodín: suit `comodin`, number 1 or 2. */
export interface Card {
  number: number;
  suit: string;
}

export const DECKS = [50, 48, 40] as const;
export const LIMITS = [100, 101] as const;
export const LEVELS: readonly ChinchonLevel[] = ["facil", "normal", "dificil"];
export const SUIT_ORDER = ["oro", "copa", "espada", "basto", "comodin"];

export const isComodin = (c: Card) => c.suit === "comodin";

export const sameCard = (a: Card, b: Card) => a.number === b.number && a.suit === b.suit;

export const cardKey = (c: Card) => `${c.number}-${c.suit}`;

/** What a loose card adds up: its number, a comodín 20 (C1.3). */
export const points = (c: Card) => (isComodin(c) ? 20 : c.number);

/** By suit, then number (comodines last). */
export function bySuit(cards: Card[]): Card[] {
  return [...cards].sort(
    (a, b) => SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit) || a.number - b.number,
  );
}

/** By number, then suit (comodines last). */
export function byNumber(cards: Card[]): Card[] {
  return [...cards].sort(
    (a, b) =>
      Number(isComodin(a)) - Number(isComodin(b)) ||
      a.number - b.number ||
      SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit),
  );
}

/** The legal moves of one card of the hand. */
export const movesOf = (moves: ChinchonMove[], card: Card) =>
  moves.filter((m) => m.card && sameCard(m.card, card));
