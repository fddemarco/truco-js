/**
 * The English deck (52 cards, two jokers and a back), for poker and other games to come. Its
 * art is drawn by `tools/art/english_deck.py` and imported with `pnpm import-art`. The Spanish
 * deck is in `cards.ts`.
 *
 * Card names are game terms, so they stay in Spanish in every locale, as the Spanish deck's do.
 * The service worker doesn't cache this art up front while no game uses it
 * (`src/service-worker.ts`): the first game that does, and plays offline, takes that out.
 */

// Relative, not $lib: plain Node (`pnpm import-art`) imports this module.
import { artUrl } from "./art.ts";

export type EnglishSuit = "spade" | "heart" | "diamond" | "club";
export type Joker = "red" | "black";

export const ENGLISH_SUITS: EnglishSuit[] = ["spade", "heart", "diamond", "club"];
/** Ace is 1; jack, queen and king are 11, 12 and 13. */
export const ENGLISH_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13] as const;
export const JOKERS: Joker[] = ["red", "black"];

export const ENGLISH_BACK = artUrl("/cards/english/back.webp");

const NAMES: Record<EnglishSuit, string> = {
  spade: "picas",
  heart: "corazones",
  diamond: "diamantes",
  club: "tréboles",
};
const INDICES: Record<number, string> = { 1: "A", 11: "J", 12: "Q", 13: "K" };

export function englishCardSrc(number: number, suit: EnglishSuit): string {
  return artUrl(`/cards/english/${number}-${suit}.webp`);
}

export function jokerSrc(joker: Joker): string {
  return artUrl(`/cards/english/joker-${joker}.webp`);
}

/** What the card's corner says: "A", "10", "K". */
export function englishIndex(number: number): string {
  return INDICES[number] ?? String(number);
}

/** "A de picas", "10 de corazones". */
export function englishCardName(number: number, suit: EnglishSuit): string {
  return `${englishIndex(number)} de ${NAMES[suit]}`;
}

export function isRed(suit: EnglishSuit): boolean {
  return suit === "heart" || suit === "diamond";
}
