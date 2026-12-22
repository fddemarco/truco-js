/**
 * What the table asks of whatever draws the two seas: the 3D table (`scene.ts`), or the flat one
 * (`FlatSeas.svelte`) where there is no WebGL. Both show what the server answered: what a shot
 * did is known before it lands, and nothing on the page tells it until then.
 */
import type { NavalView, Ship, Shot } from "./types";

/** One player's waters, as this device may see them. */
export interface Sea {
  /** Their ships: all of them if they may be seen, or else only the ones sunk. */
  ships: readonly Ship[];
  sunk: readonly Ship[];
  hits: readonly number[];
  water: readonly number[];
  /** Not shot at, but known to be water (N5.4). */
  clear: readonly number[];
}

/** Which sea: the viewer's own (the near one), or the rival's. */
export type Side = 0 | 1;

export interface SeaTable {
  seas: readonly [own: Sea, rival: Sea];
  /** The ships can still be moved. `picked` is the one the buttons and keys move. */
  placing: { picked: number } | null;
  /** The cells chosen on the rival's sea. */
  aimed: readonly number[];
  /** The keyboard's place there. */
  cursor: number | null;
  /** The last volley, to find it. */
  last: { side: Side; cells: readonly number[] } | null;
  /** The sea to look at, where both don't fit. */
  facing: Side;
}

/** What a tap or a drag asks for. The table answers with a new `set`. */
export interface SeaAsks {
  aim(cell: number): void;
  /** Whether ship `i` can be left there. */
  fits(i: number, to: Ship): boolean;
  move(i: number, to: Ship): void;
  turn(i: number, pivot: number): void;
}

export interface SeaShow {
  /** The table as it is. A volley still in the air ends at once. */
  set(table: SeaTable): void;
  /** A volley into that sea; resolves once the last shot has told what it did. */
  fire(side: Side, shots: readonly Shot[]): Promise<void>;
  dispose(): void;
}

export const other = (side: Side): Side => (side ? 0 : 1);

export function seaOf(view: NavalView, seat: number): Sea {
  const { ships, sunk, hits, water, clear } = view.seats[seat];
  return { ships: ships ?? sunk, sunk, hits, water, clear };
}

// --- how long a volley takes, in seconds at the usual pace ------------------------------------

export const FLIGHT_S = 0.75;
/** Between two shots of a volley. */
export const GAP_S = 0.24;
/** The splash or the blast. */
export const BLAST_S = 0.45;
/** A ship going down. */
export const SINK_S = 0.9;

export const landsAt = (i: number) => FLIGHT_S + GAP_S * i;
export const volleyS = (shots: readonly Shot[]) =>
  landsAt(shots.length - 1) + BLAST_S + (shots.some((s) => s.ship) ? SINK_S : 0);

/** The factor on those times: 1 at the profile's usual speed (animations ×2). */
export const firePace = (pace: number) => Math.min(1.5, Math.max(0.35, 2 * pace));
