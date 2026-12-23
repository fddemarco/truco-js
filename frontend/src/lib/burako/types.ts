/** Burako's API types (generated from the backend's models: `make gen-api`). */
import type { Schemas } from "$lib/api/client";

export type BurakoView = Schemas["BurakoView"];
export type BurakoSideView = Schemas["BurakoSideView"];
export type BurakoStepView = Schemas["BurakoStepView"];
export type BurakoEvent = Schemas["BurakoEventView"];
export type BurakoFormat = Schemas["BurakoFormat"];
export type BurakoCreate = Schemas["BurakoCreate"];
export type BurakoPlay = Schemas["BurakoPlay"];
export type BurakoMove = Schemas["BurakoMoveView"];
export type HandResult = Schemas["BurakoHandResultView"];
export type MeldView = Schemas["BurakoMeldView"];
export type TileSuit = Schemas["BurakoTileBody"]["suit"];

/** A tile: 1 to 13 of a colour, or a comodín (suit `comodin`, number 0). */
export interface Tile {
  number: number;
  suit: string;
}

/** Tiles of the hand that go down together: a new juego, or more for the side's juego `meld`. */
export interface Lay {
  tiles: Tile[];
  meld: number | null;
}

export const FORMATS: readonly { id: BurakoFormat; players: number }[] = [
  { id: "mano_a_mano", players: 2 },
  { id: "parejas", players: 4 },
];
export const TARGETS = [1500, 2000, 3000] as const;

/** The colours, in the order a hand is sorted. */
export const COLORS = ["negro", "azul", "rojo", "amarillo"] as const;

export const sameTile = (x: Tile, y: Tile) => x.number === y.number && x.suit === y.suit;

/** A key per tile: every tile is there twice, so the copies are told apart. */
export function tileKeys(tiles: readonly Tile[]): string[] {
  const seen = new Map<string, number>();
  return tiles.map((c) => {
    const face = `${c.number}-${c.suit}`;
    const copy = seen.get(face) ?? 0;
    seen.set(face, copy + 1);
    return `${face}-${copy}`;
  });
}
