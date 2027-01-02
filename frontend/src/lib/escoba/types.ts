/** Escoba's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";
import type { Suit } from "$lib/cards";

export type EscobaView = Schemas["EscobaView"];
export type EscobaSeatView = Schemas["EscobaSeatView"];
export type EscobaStepView = Schemas["EscobaStepView"];
export type EscobaMove = Schemas["EscobaMoveView"];
export type TeamCount = Schemas["TeamCountView"];
export type EscobaCreate = Schemas["EscobaCreate"];
export type EscobaFormat = Schemas["EscobaFormat"];
export type EscobaLevel = Schemas["EscobaLevel"];
export type EscobaEvent = Schemas["EventView"];

export interface Card {
  number: number;
  suit: string;
}

export const FORMATS: readonly { id: EscobaFormat; players: number }[] = [
  { id: "heads_up", players: 2 },
  { id: "pairs", players: 4 },
  { id: "three", players: 3 },
  { id: "four", players: 4 },
];
export const TARGETS = [15, 21, 30] as const;
export const LEVELS: readonly EscobaLevel[] = ["easy", "normal", "hard"];

/** A card's value towards 15: its number, jack 8, knight 9, king 10 (E1.2). */
export const value = (c: Card) => (c.number <= 7 ? c.number : c.number - 2);

export const sameCard = (a: Card, b: Card) => a.number === b.number && a.suit === b.suit;

export const suitOf = (c: Card) => c.suit as Suit;

/** The legal moves of one card of the hand. */
export const movesOf = (moves: EscobaMove[], card: Card) =>
  moves.filter((m) => sameCard(m.card, card));

export const cardKey = (c: Card) => `${c.number}-${c.suit}`;

/** The one worth a point by itself (E8.3). */
export const isSevenOfCoins = (c: Card) => c.number === 7 && c.suit === "coin";

/** The same cards, in any order. */
export const sameCards = (a: readonly Card[], b: readonly Card[]) =>
  a.length === b.length && a.every((x) => b.some((y) => sameCard(x, y)));
