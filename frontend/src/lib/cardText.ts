/**
 * A card in the player's words. Apart from `cards.ts` and `englishCards.ts`, which plain Node
 * imports too.
 */
import { cardLabel, suitLabel, type Suit } from "$lib/cards";
import { englishCardLabel, type EnglishSuit } from "$lib/englishCards";
import { i18n } from "$lib/i18n.svelte";

export const cardName = (number: number, suit: Suit): string =>
  cardLabel(number, suit, i18n.locale);
export const englishCardName = (number: number, suit: EnglishSuit): string =>
  englishCardLabel(number, suit, i18n.locale);
/** "espadas", "swords". */
export const suitText = (suit: Suit): string => suitLabel(suit, i18n.locale);
