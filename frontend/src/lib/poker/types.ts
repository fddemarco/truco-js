/** Poker's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";
import type { EnglishSuit } from "$lib/englishCards";

export type PokerView = Schemas["PokerView"];
export type PokerSeatView = Schemas["PokerSeatView"];
export type PokerStepView = Schemas["PokerStepView"];
export type PokerEvent = Schemas["PokerEventView"];
export type PokerOptions = Schemas["PokerOptionsView"];
export type PokerHint = Schemas["PokerHintView"];
export type PokerCreate = Schemas["PokerCreate"];
export type MadeHand = Schemas["MadeHandView"];
export type HandKind = Schemas["HandKind"];
export type CardModel = Schemas["CardModel-Output"];

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const STACKS = [1000, 2000, 4000] as const;
export const PACES = [4, 8, 12] as const;
/** The smallest chip: every amount is a multiple of it (H1.3). */
export const CHIP = 5;

/** A move this seat makes; `to` is the chips in front of it after a bet or a raise. */
export type PokerMove =
  { kind: "irse" } | { kind: "pasar" } | { kind: "igualar" } | { kind: "apostar"; to: number };

export interface Card {
  number: number;
  suit: EnglishSuit;
}

export const asCard = (c: CardModel): Card => ({ number: c.number, suit: c.suit as EnglishSuit });
export const sameCard = (a: CardModel, b: CardModel) => a.number === b.number && a.suit === b.suit;
export const cardKey = (c: CardModel) => `${c.number}-${c.suit}`;
