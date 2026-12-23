/** Canasta's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type CanastaView = Schemas["CanastaView"];
export type CanastaSeatView = Schemas["CanastaSeatView"];
export type CanastaSideView = Schemas["CanastaSideView"];
export type CanastaStepView = Schemas["CanastaStepView"];
export type CanastaEvent = Schemas["CanastaEventView"];
export type CanastaFormat = Schemas["CanastaFormat"];
export type CanastaCreate = Schemas["CanastaCreate"];
export type CanastaPlay = Schemas["CanastaPlay"];
export type CanastaMove = Schemas["CanastaMoveView"];
export type HandResult = Schemas["CanastaHandResultView"];
export type MeldView = Schemas["MeldView"];

export type SuitName = Schemas["CardBody"]["suit"];

/** A card: 1 to 13 of an English suit, or a joker (suit `joker`, 1 the red one, 2 the black). */
export interface Card {
  number: number;
  suit: string;
}

/** Cards for the side's juego of `number`: a new one, or more for one it has. */
export interface Lay {
  number: number;
  cards: Card[];
}

export const FORMATS: readonly { id: CanastaFormat; players: number }[] = [
  { id: "mano_a_mano", players: 2 },
  { id: "parejas", players: 4 },
  { id: "tres", players: 3 },
];
export const TARGETS = [1500, 3000, 5000] as const;

export const sameCard = (x: Card, y: Card) => x.number === y.number && x.suit === y.suit;

/** A key per card: two decks have every card twice, so the copies are told apart. */
export function cardKeys(cards: readonly Card[]): string[] {
  const seen = new Map<string, number>();
  return cards.map((c) => {
    const face = `${c.number}-${c.suit}`;
    const copy = seen.get(face) ?? 0;
    seen.set(face, copy + 1);
    return `${face}-${copy}`;
  });
}
