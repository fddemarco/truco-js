/**
 * What shows the cup game: the 3D table (`scene.ts`) or the flat one (`FlatCups.svelte`), both
 * driven by the session through this. Each call resolves once its movement is over. A show
 * draws the round it is given and decides nothing.
 */
import type { Round, Step } from "./game";
import type { Moment } from "./party";

export interface CupShow {
  /**
   * Sets the table: `cups` in a row, on a mat with room for `room` of them, and the ball in the
   * cup at `ball` or, if null, outside.
   */
  set(cups: number, ball: number | null, room: number): void;
  /**
   * Shows where the balls are before a shuffle, the first one first: their cups up, and the
   * ones still out rolling in.
   */
  present(places: readonly number[]): Promise<void>;
  /** The shuffle. `onMoment` is told each surprise of Modo Fiesta as it starts. */
  run(round: Round, onMoment?: (moment: Moment) => void): Promise<void>;
  /** The cups chosen so far, when there is more than one to choose. */
  mark(places: readonly number[]): void;
  /** The chosen cups come up and then, when some were others, the balls'. */
  reveal(choices: readonly number[], balls: readonly number[]): Promise<void>;
  /** After a round of Modo Fiesta: its traces go, and `steps` bring the row back (B7.4). */
  tidy(steps: readonly Step[]): Promise<void>;
  /** The cups turn to glass or back, for the replay. */
  turnTo(glass: boolean): Promise<void>;
  dispose(): void;
}
