/**
 * What the table asks of whatever draws the board: the 3D table (`scene.ts`), or the flat one
 * (`FlatBoard.svelte`) where there is no WebGL. Both only show what the server decided: the
 * number is in the throw before the die moves (docs/adr/0017).
 */
import { tossPace } from "$lib/stage/dice/toss";
import type { Offer, Spot } from "./board";
import type { Side } from "./rules";

export interface Hop {
  seat: number;
  token: number;
  /** The steps it goes from and to. */
  start: number;
  end: number;
  /** The tokens it sends home, and the step each was on. */
  eaten: readonly { seat: number; token: number; start: number }[];
}

export interface LudoShow {
  /** The table as it is, at once. No die: it stays as it lies. */
  set(sides: readonly Side[], die: number | null): void;
  /** What the player can choose now (nothing: none), and the token a hint points at. */
  offer(offers: readonly Offer[], hinted: number | null): void;
  /** The die goes up and turns until its number comes. */
  shake(): void;
  /** `seed` is which way it tumbles: the same for everyone who watches. */
  roll(thrown: { die: number; seed: number }): Promise<void>;
  move(hop: Hop): Promise<void>;
  /** Someone won. */
  cheer(): void;
  dispose(): void;
}

/** What a table that is drawn tells the page. */
export interface LudoAsks {
  /** The arm the player looks from. */
  home: number;
  pick: (token: number) => void;
  throwIt: () => void;
  /** The factor on every time below. */
  pace: () => number;
}

// --- how long things take, in seconds at the usual pace ----------------------------------------

/** The die goes up, waits for its number and is let go. */
export const LIFT_S = 0.3;
export const DROP_S = 0.12;
/** The longest recorded throw of one die. */
export const FLIGHT_S = 1.6;
export const ROLL_S = LIFT_S + DROP_S + FLIGHT_S;
/** A token's hop to the next square, and the way home of one that was eaten. */
export const HOP_S = 0.19;
export const EATEN_S = 0.6;

/** What is left of a throw whose shaking began `since` seconds ago (none: it starts now). */
export const rollLeft = (since: number | null): number =>
  DROP_S + FLIGHT_S + Math.max(0, LIFT_S - (since ?? 0));

export const moveSeconds = (hop: Pick<Hop, "start" | "end" | "eaten">): number =>
  (hop.end - hop.start) * HOP_S + (hop.eaten.length ? EATEN_S : 0);

/** A partida has a couple of hundred throws, so they go faster than generala's. */
export const ludoPace = (pace: number, players: number): number => 0.7 * tossPace(pace, players);

/** The way from one spot to another with an arc on top: `k` from 0 to 1. */
export const between = (a: Spot, b: Spot, k: number): Spot => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
];
