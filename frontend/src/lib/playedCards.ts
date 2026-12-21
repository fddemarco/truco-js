/**
 * How big the played cards are on the felt. They follow the room the felt has: most of it is
 * theirs (`fill`, up to a cap per device, `max`) and the rest is the margin around them; the
 * profile's `cardScale` makes them smaller, down to half, in steps of 5%.
 *
 * Each column of the felt holds two stacks, the player across on top and the one on the
 * viewer's side below. When two stacks of the chosen size don't fit one above the other, they
 * move apart sideways (the far one to the left, the near one to the right) so they can share
 * the height, and a mazo on the felt (a computer) moves into the corner they leave free on the
 * dealer's side (top right for a dealer across, bottom left for one on the viewer's side). A
 * stack never covers another or the mazo.
 */

/** The presets: the biggest the table takes (the default), and two smaller ones. */
export const CARD_SIZES = { small: 0.5, normal: 0.75, big: 1 } as const;
export type CardSize = keyof typeof CARD_SIZES;
export const CARD_SCALE_MIN = 0.5;
export const CARD_SCALE_MAX = 1;
export const CARD_SCALE_STEP = 0.05;

/**
 * A stored scale: a number in range, on a 5% step; anything else is the default. Profiles from
 * when 100% was the smallest size (up to 200%) read as the biggest.
 */
export function parseCardScale(raw: unknown): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return CARD_SIZES.big;
  const steps = Math.round(raw / CARD_SCALE_STEP);
  const scale = Math.round(steps * CARD_SCALE_STEP * 100) / 100;
  return Math.min(CARD_SCALE_MAX, Math.max(CARD_SCALE_MIN, scale));
}

/** The preset a scale is exactly, if any (the slider can sit between them). */
export function cardSizeOf(scale: number): CardSize | null {
  const hit = (Object.keys(CARD_SIZES) as CardSize[]).find(
    (k) => Math.abs(CARD_SIZES[k] - scale) < 1e-6,
  );
  return hit ?? null;
}

/** How far each card of a stack sits from the one under it, in card widths. */
export const STACK_DX = 0.17;
export const STACK_DY = 0.09;
// A stack of three cards: a card (3:2) plus the offsets, 1.68 widths tall and 1.34 wide. Two of
// them one above the other, with the winner's lift.
const STACKED_HEIGHT = 3.45;
const STACKED_WIDTH = 1.4;
// Side by side: one stack's height with the winner's lift (plus the mazo's), and both widths
// with a gap between them.
const APART_HEIGHT = 1.78;
const APART_WIDTH = 2.85;
/** How far each stack moves off the column's centre when they sit side by side, in cards. */
export const APART_SHIFT = 0.72;

export interface FeltRoom {
  /** The stacks' area in px. */
  width: number;
  height: number;
  /** Columns of stacks (players along one side). */
  cols: number;
  /** The smallest and the biggest card, in px. */
  min: number;
  max: number;
  /** How much of the room the cards take; the rest is air, split evenly around the stacks. */
  fill: number;
  /** One rem in px. */
  rem: number;
  /** The mazo's height in px, for the corner it takes among the stacks (0: it isn't there). */
  mazo: number;
}

/**
 * The played cards' width in px, how far each stack moves sideways (0 when they fit one above
 * the other), and the margin in px over the far stack and under the near one (the same as
 * between them). `scale` 1 is the biggest the table draws.
 */
export function playedCardSize(
  room: FeltRoom,
  scale: number,
): { card: number; shift: number; margin: number } {
  if (room.width <= 0 || room.height <= 0) return { card: room.min, shift: 0, margin: 0 };
  // The area's own padding and a hair around the cards.
  const height = room.height - room.rem;
  const column = room.width / Math.max(1, room.cols);
  const stacked = Math.min(height / STACKED_HEIGHT, column / STACKED_WIDTH);
  const corner = room.mazo > 0 ? room.mazo + 0.5 * room.rem : 0;
  const apart = Math.min((height - corner) / APART_HEIGHT, column / APART_WIDTH);
  const full = Math.min(room.max, room.fill * Math.max(stacked, apart));
  const card = Math.max(room.min, full * scale);
  // Side by side when one above the other would leave them no air.
  const aside = apart > stacked && card > room.fill * stacked + 0.5;
  const taken = aside ? APART_HEIGHT * card + corner : STACKED_HEIGHT * card;
  return { card, shift: aside ? APART_SHIFT * card : 0, margin: Math.max(0, height - taken) / 3 };
}

/** How far apart the cards of a stack sit once it is spread out, in card widths. */
export const SPREAD = 1.07;

/**
 * How far a stack spread out to be read moves sideways, in px, so no card leaves the stacks'
 * area (`width`). `centre` is the middle of the stack, from the area's left edge.
 */
export function spreadNudge(centre: number, card: number, cards: number, width: number): number {
  const half = (card * (1 + SPREAD * Math.max(0, cards - 1))) / 2;
  if (2 * half >= width) return width / 2 - centre;
  return Math.max(0, half - centre) - Math.max(0, centre + half - width);
}
