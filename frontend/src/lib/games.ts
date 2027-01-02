/**
 * The games hub's catalogue: every game the app offers or will offer, in the order the hub
 * shows them. Each is the `entry.ts` of its own folder, so this file lists none (docs/adding-a-game.md).
 * A game's name is in each language, and some are the same in both (docs/vocabulary.md).
 */
import type { RoomOptions } from "$lib/api/client";
import { byGame } from "$lib/byGame";
import { cardSrc, type Suit } from "$lib/cards";
import { flags, gamesInApp } from "$lib/flags";
import { inLocale, type Label, type MessageKey } from "$lib/i18n.svelte";
import type { Published } from "$lib/published";

/** Games played at a table with other people or bots, set up with the shared screens: the API's. */
export type TableGameId = RoomOptions["game"];

/** Kinds of game, as the hub groups them. Social and arcade games join later. */
export type GameGroup = "cards" | "table" | "solitaires";

export interface GameEntry {
  /** Its folder's name, and its address: `/<id>`. */
  id: string;
  name: Label;
  /** `solitaires`: for one person, played entirely in the browser (docs/adr/0013). */
  group: GameGroup;
  /** Its place in the group. Without one it goes after those that have it, by name. */
  order?: number;
  hint: MessageKey;
  /** Still being built: the hub shows it shut, as coming soon. */
  soon?: boolean;
  players: readonly [min: number, max: number];
  /** False for a game so simple that how to play says it all: its home has no Aprender. */
  lessons?: false;
  /** False for a game with its own speeds: the settings don't offer the table's. */
  paced?: false;
  /** The cards fanned on its tile, a hand that says what the game is about. */
  cards?: readonly (readonly [number, Suit])[];
  /** Images fanned there instead, for a game that isn't played with the Spanish deck. */
  art?: readonly string[];
  /**
   * A card game's paint in the arcade look ($lib/look): light, middle and dark. White text has to
   * read on all of them. A game without it keeps its own look.
   */
  paint?: readonly [string, string, string];
}

/**
 * An entry as the hub reads it, with its name in the player's language. `href` opens the game's own
 * section; null: coming soon.
 */
export type Game = Omit<GameEntry, "name"> & { readonly name: string; href: string | null };

const last = Number.MAX_SAFE_INTEGER;
/**
 * The games to show, never a deprecated one: every one, or those the app has and the ones it announces (`published.json`,
 * written in /dev).
 */
export const offered = (
  games: readonly GameEntry[],
  every: boolean,
  inApp: Published["games"] = gamesInApp,
): GameEntry[] =>
  games
    .filter((g) => inApp[g.id] !== "deprecated" && (every || inApp[g.id]))
    .map((g) => (every ? g : { ...g, soon: g.soon || inApp[g.id] === "soon" }));

/** Every game there is, whatever this build shows. */
export const ENTRIES = Object.values(
  byGame(import.meta.glob<GameEntry>("./*/entry.ts", { eager: true, import: "default" })),
);

export const GAMES: readonly Game[] = offered(ENTRIES, flags.everyGame)
  .sort((a, b) => (a.order ?? last) - (b.order ?? last) || a.name.es.localeCompare(b.name.es, "es"))
  .map(({ name, ...g }) => ({
    ...g,
    get name() {
      return inLocale(name);
    },
    href: g.soon ? null : `/${g.id}`,
  }));

const SOLO_GAMES = GAMES.filter((g) => g.group === "solitaires");

export const GROUPS: readonly { id: GameGroup; title: MessageKey }[] = [
  { id: "cards", title: "hub.group.cards" },
  { id: "table", title: "hub.group.table" },
  { id: "solitaires", title: "hub.group.solitaires" },
];

export function gamesIn(group: GameGroup): Game[] {
  return GAMES.filter((g) => g.group === group);
}

/** The art fanned on a game's tile: its own, or its cards. */
export function tileCards(game: Pick<GameEntry, "art" | "cards">): string[] {
  return game.art ? [...game.art] : (game.cards ?? []).map(([n, s]) => cardSrc(n, s));
}

/**
 * Whether a page is a game being played: any table (`/play/<id>`), or a one-player game
 * (`/<game>/play`). There the app's own bar is off and the music is the table's.
 */
export const isPlayPath = (path: string): boolean =>
  /^\/play\/[^/]+/.test(path) || SOLO_GAMES.some((g) => path.startsWith(`/${g.id}/play`));

export const nameOfGame = (id: string): string => {
  const entry = ENTRIES.find((g) => g.id === id);
  return entry ? inLocale(entry.name) : id;
};
