/**
 * What the table asks of whatever draws the board: the 3D table (`scene.ts`), or the flat one
 * (`FlatBoard.svelte`) where there is no WebGL. Both only show what the server rolled and what
 * the rules allow (docs/adr/0017).
 */
import { TOSS_S } from "$lib/stage/dice/toss";
import type { Side } from "./layout";
import type { Checkers } from "./rules";

export interface BoardDie {
  n: number;
  /** Already played. */
  spent: boolean;
}

/** What the player choosing a turn may do now, by their own numbers. */
export interface Choice {
  side: Side;
  /** Points (or the bar) with a checker that can move. */
  starts: readonly number[];
  picked: number | null;
  /** Where the picked one can go. */
  ends: readonly number[];
}

export interface BoardTable {
  /** Each player's checkers by their own numbers, the near one first. */
  sides: readonly [near: Checkers, far: Checkers];
  /** The near player's checkers are the dark ones. */
  nearDark: boolean;
  choice: Choice | null;
  /** None: the last ones stay, as already played. */
  dice: readonly BoardDie[];
  /** The doubling cube, if they play with it. */
  cube: { value: number; owner: Side | null } | null;
}

/** What a tap or a drag asks for, by the numbers of whoever is choosing. */
export interface BoardAsks {
  tap(point: number): void;
  /** A checker is held: where it can go is lit. */
  hold(start: number): void;
  drop(start: number, end: number | null): void;
  /** The cup, or the dice. */
  throwIt(): void;
}

export interface Throw {
  dice: readonly number[];
  /** Which way they tumble: the same for everyone who watches. */
  seed: number;
}

export interface BoardShow {
  /** The table as it is. A checker that isn't where it was goes there. */
  set(table: BoardTable): void;
  /** The dice go in the cup and it shakes until the throw comes. */
  shake(): void;
  roll(thrown: Throw): Promise<void>;
  dispose(): void;
}

/** A checker going from one point to another, in seconds at the usual pace. */
export const MOVE_S = 0.42;
/** There is a throw every turn, so they go a little faster than generala's. */
const BRISK = 0.8;
/** The factor on the times: `BRISK` at the profile's usual speed (animations ×2). */
export const paceFrom = (pace: number) => Math.min(1.4, Math.max(0.4, 2 * pace)) * BRISK;
export { TOSS_S };
