/**
 * The games hub's catalogue: every game the app offers or will offer, in the order the hub
 * shows them. A game with `href` opens its own section (home, setup, learning, rules); one
 * without is still being built and shows as coming soon. Game names are game terms, so they
 * stay in Spanish in every language.
 */
import { cardSrc, type Suit } from "$lib/cards";
import { englishCardSrc, jokerSrc } from "$lib/englishCards";
import type { MessageKey } from "$lib/i18n.svelte";
import { NAME as PALABRAS } from "$lib/palabras/types";

/** Games played at a table with other people or bots, set up with the shared screens. */
export type TableGameId =
  | "truco"
  | "escoba"
  | "chinchon"
  | "conga"
  | "chancho"
  | "casita"
  | "canasta"
  | "domino"
  | "palabras"
  | "generala"
  | "naval"
  | "poker";
/** Games for one person, played entirely in the browser (docs/adr/0013). */
export const SOLO_GAMES = ["mahjong", "solitario", "bolita"] as const;
export type SoloGameId = (typeof SOLO_GAMES)[number];
export type GameId = TableGameId | SoloGameId;

/** Kinds of game, as the hub groups them. Social and arcade games join later. */
export type GameGroup = "cartas" | "mesa" | "solitarios";

export interface GameEntry {
  id: GameId;
  name: string;
  group: GameGroup;
  hint: MessageKey;
  /** Its section's home; null while it is being built. */
  href: string | null;
  players: readonly [min: number, max: number];
  /** The cards fanned on its tile, a hand that says what the game is about. */
  cards?: readonly (readonly [number, Suit])[];
  /** Images fanned there instead, for a game that isn't played with the Spanish deck. */
  art?: readonly string[];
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
    id: "conga",
    name: "Conga",
    group: "cartas",
    hint: "hub.conga",
    href: "/conga",
    players: [2, 4],
    cards: [
      [11, "copa"],
      [12, "copa"],
      [1, "oro"],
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
  {
    id: "casita",
    name: "Casita robada",
    group: "cartas",
    hint: "hub.casita",
    href: "/casita",
    players: [2, 4],
    cards: [
      [12, "oro"],
      [12, "copa"],
      [6, "espada"],
    ],
  },
  {
    id: "canasta",
    name: "Canasta",
    group: "cartas",
    hint: "hub.canasta",
    href: "/canasta",
    players: [2, 4],
    art: [englishCardSrc(13, "heart"), englishCardSrc(13, "spade"), jokerSrc("red")],
  },
  {
    id: "poker",
    name: "Póker",
    group: "cartas",
    hint: "hub.poker",
    href: "/poker",
    players: [2, 6],
    art: [englishCardSrc(1, "spade"), englishCardSrc(13, "heart")],
  },
  {
    id: "domino",
    name: "Dominó",
    group: "mesa",
    hint: "hub.domino",
    href: "/domino",
    players: [2, 4],
    art: ["/domino/5-3.svg", "/domino/6-6.svg", "/domino/6-5.svg"],
  },
  {
    id: "palabras",
    name: PALABRAS,
    group: "mesa",
    hint: "hub.palabras",
    href: "/palabras",
    players: [2, 4],
    art: ["/palabras/tablero.svg"],
  },
  {
    id: "generala",
    name: "Generala",
    group: "mesa",
    hint: "hub.generala",
    href: "/generala",
    players: [2, 6],
    art: ["/generala/dados.svg"],
  },
  {
    id: "naval",
    name: "Batalla naval",
    group: "mesa",
    hint: "hub.naval",
    href: "/naval",
    players: [2, 2],
    art: ["/naval/mar.svg"],
  },
  {
    id: "solitario",
    name: "Solitario español",
    group: "solitarios",
    hint: "hub.solitario",
    href: "/solitario",
    players: [1, 1],
    cards: [
      [12, "oro"],
      [11, "copa"],
      [10, "espada"],
      [7, "basto"],
    ],
  },
  {
    id: "mahjong",
    name: "Mahjong solitario",
    group: "solitarios",
    hint: "hub.mahjong",
    href: "/mahjong",
    players: [1, 1],
    art: ["/mahjong/fan-b1.svg", "/mahjong/fan-dr.svg", "/mahjong/fan-d1.svg"],
  },
  {
    id: "bolita",
    name: "¿Dónde está la bolita?",
    group: "solitarios",
    hint: "hub.bolita",
    href: "/bolita",
    players: [1, 1],
    art: ["/bolita/vasos.svg"],
  },
];

export const GROUPS: readonly { id: GameGroup; title: MessageKey }[] = [
  { id: "cartas", title: "hub.group.cartas" },
  { id: "mesa", title: "hub.group.mesa" },
  { id: "solitarios", title: "hub.group.solitarios" },
];

export function gamesIn(group: GameGroup): GameEntry[] {
  return GAMES.filter((g) => g.group === group);
}

/** The art fanned on a game's tile: its own, or its cards. */
export function tileCards(game: GameEntry): string[] {
  return game.art ? [...game.art] : (game.cards ?? []).map(([n, s]) => cardSrc(n, s));
}

/**
 * Whether a page is a game being played: any table (`/play/<id>`), or a one-player game
 * (`/<game>/play`). There the app's own bar is off and the music is the table's.
 */
export const isPlayPath = (path: string): boolean =>
  /^\/play\/[^/]+/.test(path) || SOLO_GAMES.some((id) => path.startsWith(`/${id}/play`));

export const nameOfGame = (id: GameId): string => GAMES.find((g) => g.id === id)?.name ?? id;
