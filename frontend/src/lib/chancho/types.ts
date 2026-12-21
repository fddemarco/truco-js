/** Chancho va's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";
import type { Suit } from "$lib/cards";

export type ChanchoView = Schemas["ChanchoView"];
export type ChanchoSeatView = Schemas["ChanchoSeatView"];
export type ChanchoStepView = Schemas["ChanchoStepView"];
export type ChanchoCreate = Schemas["ChanchoCreate"];
export type ChanchoLevel = Schemas["ChanchoLevel"];
export type ChanchoEvent = Schemas["EventView"];
export type RoundResult = Schemas["RoundResultView"];

export interface Card {
  number: number;
  suit: string;
}

export const LEVELS: readonly ChanchoLevel[] = ["facil", "normal", "dificil"];
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

export const sameCard = (a: Card, b: Card) => a.number === b.number && a.suit === b.suit;

export const suitOf = (c: Card) => c.suit as Suit;

/** The word's letters a seat has: "CHA" for three (V8.1). */
export const lettersOf = (word: string, n: number) => word.slice(0, n);
