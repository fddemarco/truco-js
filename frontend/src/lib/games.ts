/**
 * The games hub's catalogue: every game the app offers or will offer, in the order the hub
 * shows them. A game with `href` opens its own section (home, setup, learning, rules); one
 * without is still being built and shows as coming soon. Game names are game terms, so they
 * stay in Spanish in every language.
 */
import { cardSrc, type Suit } from "$lib/cards";
import type { MessageKey } from "$lib/i18n.svelte";

export type GameId = "truco" | "escoba" | "chinchon" | "chancho";

/** Kinds of game, as the hub groups them. Social and arcade games join later. */
export type GameGroup = "cartas";

export interface GameEntry {
  id: GameId;
  name: string;
  group: GameGroup;
  hint: MessageKey;
  /** Its section's home; null while it is being built. */
  href: string | null;
  players: readonly [min: number, max: number];
  /** The cards fanned on its tile, a hand that says what the game is about. */
  cards: readonly (readonly [number, Suit])[];
}

export const GAMES: readonly GameEntry[] = [
  {
    id: "truco",
    name: "Truco",
    group: "cartas",
    hint: "hub.truco",
    href: "/truco",
    players: [2, 6],
    cards: [
      [1, "espada"],
      [1, "basto"],
      [7, "espada"],
    ],
  },
  {
    id: "escoba",
    name: "Escoba de 15",
    group: "cartas",
    hint: "hub.escoba",
    href: "/escoba",
    players: [2, 4],
    cards: [
      [7, "oro"],
      [5, "copa"],
      [3, "basto"],
    ],
  },
  {
    id: "chinchon",
    name: "Chinchón",
    group: "cartas",
    hint: "hub.chinchon",
    href: "/chinchon",
    players: [2, 4],
    cards: [
      [5, "copa"],
      [6, "copa"],
      [7, "copa"],
    ],
  },
  {
    id: "chancho",
    name: "Chancho va",
    group: "cartas",
    hint: "hub.chancho",
    href: "/chancho",
    players: [3, 6],
    cards: [
      [4, "espada"],
      [4, "basto"],
      [4, "oro"],
      [4, "copa"],
    ],
  },
];

export const GROUPS: readonly { id: GameGroup; title: MessageKey }[] = [
  { id: "cartas", title: "hub.group.cartas" },
];

export function gamesIn(group: GameGroup): GameEntry[] {
  return GAMES.filter((g) => g.group === group);
}

/** The art of a tile's cards. */
export function tileCards(game: GameEntry): string[] {
  return game.cards.map(([n, s]) => cardSrc(n, s));
}

export const nameOfGame = (id: GameId): string => GAMES.find((g) => g.id === id)?.name ?? id;
