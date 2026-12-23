/** Every game that is set up with the shared screens. A new one is added here. */
import type { TableGameId } from "$lib/games";
import { CANASTA } from "$lib/canasta/setup";
import { CASITA } from "$lib/casita/setup";
import { CHANCHO } from "$lib/chancho/setup";
import { CHINCHON } from "$lib/chinchon/setup";
import { CONGA } from "$lib/conga/setup";
import { DOMINO } from "$lib/domino/setup";
import { ESCOBA } from "$lib/escoba/setup";
import { GENERALA } from "$lib/generala/setup";
import { NAVAL } from "$lib/naval/setup";
import { PALABRAS } from "$lib/palabras/setup";
import { POKER } from "$lib/poker/setup";
import type { SetupGame } from "./game";
import { TRUCO } from "./truco.svelte";

/** A game whose options only it reads. */
export type AnyGame = SetupGame<any>;

const GAMES: Record<TableGameId, AnyGame> = {
  truco: TRUCO,
  escoba: ESCOBA,
  chinchon: CHINCHON,
  conga: CONGA,
  chancho: CHANCHO,
  casita: CASITA,
  canasta: CANASTA,
  domino: DOMINO,
  palabras: PALABRAS,
  generala: GENERALA,
  naval: NAVAL,
  poker: POKER,
};

export const setupOf = (game: string): AnyGame => GAMES[game as TableGameId] ?? TRUCO;
