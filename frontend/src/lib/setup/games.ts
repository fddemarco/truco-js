/** Every game that is set up with the shared screens. A new one is added here. */
import type { TableGameId } from "$lib/games";
import { CANASTA } from "$lib/canasta/setup";
import { CHANCHO } from "$lib/chancho/setup";
import { CHINCHON } from "$lib/chinchon/setup";
import { DOMINO } from "$lib/domino/setup";
import { ESCOBA } from "$lib/escoba/setup";
import { GENERALA } from "$lib/generala/setup";
import { PALABRAS } from "$lib/palabras/setup";
import type { SetupGame } from "./game";
import { TRUCO } from "./truco.svelte";

/** A game whose options only it reads. */
export type AnyGame = SetupGame<any>;

const GAMES: Record<TableGameId, AnyGame> = {
  truco: TRUCO,
  escoba: ESCOBA,
  chinchon: CHINCHON,
  chancho: CHANCHO,
  canasta: CANASTA,
  domino: DOMINO,
  palabras: PALABRAS,
  generala: GENERALA,
};

export const setupOf = (game: string): AnyGame => GAMES[game as TableGameId] ?? TRUCO;
