/** Dominó's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type DominoView = Schemas["DominoView"];
export type DominoSeatView = Schemas["DominoSeatView"];
export type DominoStepView = Schemas["DominoStepView"];
export type DominoMove = Schemas["DominoMoveView"];
export type DominoEvent = Schemas["DominoEventView"];
export type DominoFormat = Schemas["DominoFormat"];
export type DominoCreate = Schemas["DominoCreate"];
export type HandResult = Schemas["DominoHandResultView"];
export type Side = Schemas["Side"];

/** A tile by its two numbers; in the line, `a` is the one on the left. */
export interface Tile {
  a: number;
  b: number;
}

export const FORMATS: readonly { id: DominoFormat; players: number }[] = [
  { id: "mano_a_mano", players: 2 },
  { id: "parejas", players: 4 },
  { id: "tres", players: 3 },
  { id: "cuatro", players: 4 },
];
export const TARGETS = [50, 100] as const;

export const sameTile = (x: Tile, y: Tile) =>
  (x.a === y.a && x.b === y.b) || (x.a === y.b && x.b === y.a);

/** The same for a tile however it lies. */
export const tileKey = ({ a, b }: Tile) => `${Math.max(a, b)}-${Math.min(a, b)}`;

export const isDouble = ({ a, b }: Tile) => a === b;

export const pips = (tiles: readonly Tile[]) => tiles.reduce((n, t) => n + t.a + t.b, 0);
