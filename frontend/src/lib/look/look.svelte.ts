/**
 * The games' look, the player's choice, kept in the profile. It dresses the games' own pages
 * (homes, setup, lessons, rules, rooms and tables); the hub and the settings keep theirs.
 * - The classic one: wood and felt, the values of `table.css`.
 * - The themes: other values for the same variables (`themes.css`), for every game.
 * - Arcade (moving paint, slate panels, chunky buttons and sturdy lettering, `arcade.css`): only
 *   for the card games, each with its paint. The others stay classic under it.
 *
 * The page carries it as `data-look` on <html> (routes/+layout.svelte); no rule of a game
 * depends on it.
 */
import { GAMES } from "$lib/games";
import { profile, type Look } from "$lib/profile.svelte";

/** The games the arcade look dresses, played with cards: those with a paint of their own (their entry's). */
export const CARD_GAMES = GAMES.filter((g) => g.paint).map((g) => g.id);

export const isCardGame = (id: string | null): id is string =>
  CARD_GAMES.some((game) => game === id);

/**
 * The game at `/play/<id>`, whose address doesn't say which: the page names it once it knows.
 * Until then it is the game whose pages the player comes from, so going from a game's setup to
 * its table changes nothing.
 */
const table = $state<{ game: string | null }>({ game: null });
export function nameTable(game: string | null): void {
  table.game = game;
}

/** The game a page belongs to, if any. */
export function gameAt(path: string): string | null {
  if (path.startsWith("/play/")) return table.game;
  return (
    GAMES.find((g) => g.href && (path === g.href || path.startsWith(`${g.href}/`)))?.id ?? null
  );
}

/** The look a page has: the chosen one where it reaches, else the classic one. */
export function lookAt(path: string, look: Look = profile.look): Look {
  if (look === "arcade") return arcadeGame(path, look) ? look : "classic";
  return gameAt(path) ? look : "classic";
}

/** The card game a page belongs to while the arcade look is on; null where it doesn't reach. */
export function arcadeGame(path: string, look: Look = profile.look): string | null {
  const game = gameAt(path);
  return look === "arcade" && isCardGame(game) ? game : null;
}
