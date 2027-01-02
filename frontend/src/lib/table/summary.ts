/** What the end of a game says (Summary.svelte), put together by each game's `summary.ts`. */
import { medalSrc } from "$lib/achievements/medal";
import { avatarSrc, characterFor } from "$lib/avatar/avatar";
import type { TableSeatView } from "./types";

export interface Side {
  name: string;
  score: number;
  won: boolean;
  mine: boolean;
}

export interface Tile {
  id: string;
  /** A picture's address. */
  medal: string;
  title: string;
  text: string;
  value?: number | string;
  face?: { src: string; name: string };
}

export interface End {
  outcome: "win" | "lose" | "neutral";
  title: string;
  sides: Side[];
  tiles: Tile[];
}

/** A tile's medal, from one of the drawings of the game's achievements. */
export const tileMedal = (glyph: string): string => medalSrc("gold", glyph);

export function faceOf(seat: TableSeatView): NonNullable<Tile["face"]> {
  return { src: avatarSrc(seat.character ?? characterFor(seat.seat)), name: seat.name };
}

/** Whoever has the most of something, or null when nobody has any. */
export function most<T>(all: readonly T[], of: (each: T) => number): T | null {
  const best = Math.max(0, ...all.map(of));
  return best ? (all.find((each) => of(each) === best) ?? null) : null;
}
