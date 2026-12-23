/**
 * The card games' look: the classic one (wood and felt) or arcade (moving paint, slate panels,
 * chunky buttons and sturdy lettering, `arcade.css`). It is the player's choice, kept in the
 * profile, and it dresses only the card games: their homes, setup, lessons, rules, rooms and
 * tables. The hub, the settings and the other games keep their own.
 *
 * The page carries it as `data-look` on <html> (routes/+layout.svelte); no rule of a game
 * depends on it.
 */
import { GAMES, type GameId } from "$lib/games";
import { profile, type Look } from "$lib/profile.svelte";

/** The games played with cards, the Spanish deck or the English one. */
export const CARD_GAMES = [
  "truco",
  "escoba",
  "chinchon",
  "conga",
  "chancho",
  "casita",
  "canasta",
  "poker",
  "solitario",
] as const satisfies readonly GameId[];
export type CardGame = (typeof CARD_GAMES)[number];

export const isCardGame = (id: string | null | undefined): id is CardGame =>
  (CARD_GAMES as readonly unknown[]).includes(id);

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

/** The card game a page belongs to while the arcade look is on; null where it doesn't reach. */
export function arcadeGame(path: string, look: Look = profile.look): CardGame | null {
  const game = gameAt(path);
  return look === "arcade" && isCardGame(game) ? game : null;
}
