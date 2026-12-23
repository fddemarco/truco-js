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
