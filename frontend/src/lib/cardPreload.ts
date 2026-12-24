import { cardBack } from "./cardBack";
import { cardSrc, NUMBERS, SUITS } from "./cards";
import {
  ENGLISH_BACK,
  ENGLISH_NUMBERS,
  ENGLISH_SUITS,
  englishCardSrc,
  JOKERS,
  jokerSrc,
} from "./englishCards";

/**
 * A deck's pictures, fetched when its table opens and held for the page's life. A rival's card
 * is first seen as it is played, and its flight lasts about 0.3 s: fetched then, it flew blank
 * and its face popped in once it had landed.
 */
export type Deck = "spanish" | "english";

const DECKS: Record<Deck, () => string[]> = {
  spanish: () => [cardBack(), ...SUITS.flatMap((s) => NUMBERS.map((n) => cardSrc(n, s)))],
  english: () => [
    ENGLISH_BACK,
    ...ENGLISH_SUITS.flatMap((s) => ENGLISH_NUMBERS.map((n) => englishCardSrc(n, s))),
    ...JOKERS.map(jokerSrc),
  ],
};

const held = new Map<string, HTMLImageElement>();
const decks = new Set<Deck>();

// The browser keeps loaded images apart for each service worker that serves the page: once a new
// version's takes over mid-game, the ones held would be fetched again as they are played.
if (typeof navigator !== "undefined")
  navigator.serviceWorker?.addEventListener("controllerchange", () => {
    held.clear();
    decks.forEach(preloadDeck);
  });

export function preloadDeck(deck: Deck): void {
  decks.add(deck);
  for (const src of DECKS[deck]()) {
    if (held.has(src)) continue;
    const img = new Image();
    // The cards already on the table go first.
    img.fetchPriority = "low";
    // Asked for again the next time a table opens.
    img.onerror = () => held.delete(src);
    img.src = src;
    held.set(src, img);
  }
}
