/**
 * What the table asks of whatever draws the dice: the 3D table (`scene.ts`), or the flat one
 * (`FlatDice.svelte`) where there is no WebGL. Both only show what the server rolled: the
 * numbers are in the throw before a die moves (docs/adr/0017).
 */

/** A roll as the server tells it. */
export interface Throw {
  /** How the five dice lie after it. */
  dice: readonly number[];
  /** The indexes of the dice that weren't rolled. */
  kept: readonly number[];
  /** Which way they tumble: the same for everyone who watches. */
  seed: number;
}

export interface DiceShow {
  /** The table as it is, without a throw: `kept` stand on the rack. No dice: they stay as they
   * were, until the next throw picks them up. */
  set(dice: readonly number[], kept: readonly number[]): void;
  /** The dice not `kept` go in the cup and it shakes until the throw comes. */
  shake(kept: readonly number[]): void;
  roll(thrown: Throw): Promise<void>;
  /** Five of a kind. */
  cheer(): void;
  dispose(): void;
}

// --- how long a throw takes, in seconds at the usual pace -------------------------------------

/** Dice into the cup and up with it, a shake, and the cup tipping over. */
export const LIFT_S = 0.75;
export const SHAKE_S = 0.35;
export const TIP_S = 0.18;
/** The longest recorded throw (`throws.json`). */
export const FLIGHT_S = 1.8;
export const TOSS_S = LIFT_S + SHAKE_S + TIP_S + FLIGHT_S;

/** What is left of a throw whose shaking began `since` seconds ago (none: it starts now). */
export const tossLeft = (since: number | null): number =>
  TIP_S + FLIGHT_S + Math.max(0, LIFT_S + SHAKE_S - (since ?? 0));

/**
 * The factor on those times. The recordings look like real dice at the profile's usual speed
 * (animations ×2), so that is 1; where many play, everyone's throws go a little faster.
 */
export function tossPace(pace: number, players: number): number {
  return Math.min(1.4, Math.max(0.4, 2 * pace)) * (players > 3 ? 0.75 : 1);
}
