/** Every game that is set up with the shared screens, each by its `lib/<id>/setup.ts`. */
import { byGame } from "$lib/byGame";
import type { SetupGame } from "./game";
import { TRUCO } from "./truco.svelte";

/** A game whose options only it reads. */
export type AnyGame = SetupGame<any>;

export const SETUPS = byGame(
  import.meta.glob<AnyGame>(["../*/setup.ts", "!./setup.ts"], { eager: true, import: "default" }),
);

export const setupOf = (game: string): AnyGame => SETUPS[game] ?? TRUCO;
