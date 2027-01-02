/** The game that this device left halfway, for the home of its game to offer the way back. */
import { savedLocalGame } from "$lib/local/localTable";
import { leftGames } from "./storage";

/** Where to go on with the last one left; null if there is none, or it is no longer kept. */
export function wayBack(game: string): string | null {
  const id = leftGames(game).find((each) => savedLocalGame(each) !== null);
  return id ? `/play/${id}` : null;
}
