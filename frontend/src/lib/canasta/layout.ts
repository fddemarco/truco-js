/** Where the cards of a hand lie: in one row, or more when their corners would be too narrow. */
import { CANASTA, isRed, isWild } from "./rules";
import type { Card } from "./types";

export interface Placed {
  /** From the row's left edge, px. */
  x: number;
  row: number;
}

const SAME = 0.7; // the step between cards of one number, against the one between numbers

/**
 * Overlapping rows of cards `card` px wide in `width` px. A card shows at least `strip` px of
 * its left side (its corner), or the hand takes another row; cards of one number sit closer.
 */
export function layHand(
  hand: readonly Card[],
  width: number,
  card: number,
  strip: number,
): { places: Placed[]; rows: number } {
  const n = hand.length;
  if (!n || width <= 0) return { places: hand.map(() => ({ x: 0, row: 0 })), rows: 1 };
  const perRow = Math.max(1, Math.floor((width - card) / strip) + 1);
  const rows = Math.ceil(n / perRow);
  const places: Placed[] = [];
  for (let row = 0, start = 0; row < rows; row++) {
    const size = Math.ceil((n - start) / (rows - row));
    const cards = hand.slice(start, start + size);
    const weights = cards
      .slice(1)
      .map((c, i) => (c.number === cards[i].number && c.suit !== "joker" ? SAME : 1));
    const sum = weights.reduce((a, b) => a + b, 0);
    const step = sum ? Math.min(card * 0.85, (width - card) / sum) : 0;
    let x = (width - card - step * sum) / 2;
    cards.forEach((_, i) => {
      if (i) x += step * weights[i - 1];
      places.push({ x, row });
    });
    start += size;
  }
  return { places, rows };
}

/**
 * A juego's cards from the back to the front: the comodines first, so that the card on top is
 * a natural one and says the number; a canasta's top card is red if it is clean and black if
 * it isn't, as at a real table.
 */
export function stacked(cards: readonly Card[]): Card[] {
  const wilds = cards.filter(isWild);
  const naturals = cards.filter((c) => !isWild(c));
  if (cards.length < CANASTA) return [...wilds, ...naturals];
  const onTop = (c: Card) => Number(isRed(c) === !wilds.length);
  return [...wilds, ...naturals.sort((x, y) => onTop(x) - onTop(y))];
}

/** How far down each card of a juego starts, in card widths. */
export const STEP = 0.32;
/** A card's height, and the most cards a juego shows one under the other, in card widths. */
export const TALL = 1.5;
const GAP = 1.14;
const ROOMY = 5; // a side with fewer juegos leaves room for these
const DEEP = 4; // and for juegos of this many cards

/**
 * How wide a side's juegos are drawn, by how many cards each has: all of them fit across, and
 * the tallest one down (a canasta is a pile, so six cards at most).
 */
export function meldWidth(
  width: number,
  height: number,
  sizes: readonly number[],
  max: number,
): number {
  const across = width / (Math.max(sizes.length, ROOMY) * GAP);
  const tallest = Math.max(DEEP, ...sizes.map((n) => (n < CANASTA ? n : 1)));
  const down = height / (TALL + (tallest - 1) * STEP);
  return Math.max(14, Math.min(max, across, down));
}
