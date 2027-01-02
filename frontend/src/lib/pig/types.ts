/** Pig's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";
import type { Suit } from "$lib/cards";

export type PigView = Schemas["PigView"];
export type PigSeatView = Schemas["PigSeatView"];
export type PigStepView = Schemas["PigStepView"];
export type PigCreate = Schemas["PigCreate"];
export type PigLevel = Schemas["PigLevel"];
export type PigEvent = Schemas["EventView"];
export type RoundResult = Schemas["RoundResultView"];

export interface Card {
  number: number;
  suit: string;
}

export const LEVELS: readonly PigLevel[] = ["easy", "normal", "hard"];
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

export const sameCard = (a: Card, b: Card) => a.number === b.number && a.suit === b.suit;

export const suitOf = (c: Card) => c.suit as Suit;

/** The word's letters a seat has: "CHA" for three (V8.1). */
