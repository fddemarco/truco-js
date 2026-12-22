/**
 * What shows the cup game: the 3D table (`scene.ts`) or the flat one (`FlatCups.svelte`), both
 * driven by the session through this. Each call resolves once its movement is over. A show
 * draws the round it is given and decides nothing.
 */
import type { Round } from "./game";

export interface CupShow {
  /** Sets the table: `cups` in a row, and the ball in the cup at `ball` or, if null, outside. */
  set(cups: number, ball: number | null): void;
  /** Shows where the ball is before a shuffle: its cup up, the ball rolling in if it is out. */
  present(place: number): Promise<void>;
  /** The shuffle. */
  run(round: Round): Promise<void>;
  /** The chosen cup comes up and, when it was another one, the ball's too. */
  reveal(choice: number, ball: number): Promise<void>;
  /** The cups turn to glass or back, for the replay. */
  turnTo(glass: boolean): Promise<void>;
  dispose(): void;
}
