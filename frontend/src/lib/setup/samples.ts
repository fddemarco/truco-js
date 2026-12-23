/** For the tests: how a new table of each game but truco starts, its `lib/<id>/sample.ts`. */
import { byGame } from "$lib/byGame";

export interface SetupSample {
  /** The options as the player finds them. */
  options: Record<string, unknown>;
  places: number;
  /** The champion, if it plays in the browser; null: the server's dificil. */
  bot: string | null;
}

export const SAMPLES = byGame(
  import.meta.glob<SetupSample>("../*/sample.ts", { eager: true, import: "default" }),
);
