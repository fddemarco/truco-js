/** Casita robada's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";
import type { Suit } from "$lib/cards";

export type CasitaView = Schemas["CasitaView"];
export type CasitaSeatView = Schemas["CasitaSeatView"];
export type CasitaStepView = Schemas["CasitaStepView"];
export type CasitaMove = Schemas["CasitaMoveView"];
export type CasitaCreate = Schemas["CasitaCreate"];
export type CasitaEvent = Schemas["EventView"];

export interface Card {
  number: number;
  suit: string;
}

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const TARGETS = [1, 2, 3] as const;

export const sameCard = (a: Card, b: Card) => a.number === b.number && a.suit === b.suit;
export const cardKey = (c: Card) => `${c.number}-${c.suit}`;
export const suitOf = (c: Card) => c.suit as Suit;

/** The legal moves of one card of the hand. */
export const movesOf = (moves: readonly CasitaMove[], card: Card) =>
  moves.filter((m) => sameCard(m.card, card));

/** The places of the table: a card keeps its own while it is there, and a new one takes the
 * first that is free, so nothing moves when a card comes or goes. `last` is how it was. */
export function arrange(last: readonly (Card | null)[], table: readonly Card[]): (Card | null)[] {
  const places = last.map((c) => (c && table.some((x) => sameCard(x, c)) ? c : null));
  for (const card of table) {
    if (places.some((c) => c && sameCard(c, card))) continue;
    const free = places.indexOf(null);
    if (free < 0) places.push(card);
    else places[free] = card;
  }
  while (places.length && places[places.length - 1] === null) places.pop();
  return places;
}
