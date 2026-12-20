/**
 * How big the played cards are on the felt. The table picks a size for the room it has (the
 * smallest setting, "Pequeño"); the profile's `cardScale` makes them up to twice as big, in
 * steps of 5%, as long as the felt has room for them.
 *
 * Each column of the felt holds two stacks, the player across on top and the one on the
 * viewer's side below. When two stacks of the chosen size no longer fit one above the other,
 * they move apart sideways (the far one to the left, the near one to the right) so they can
 * share the height, and the mazo moves into the corner they leave free on the dealer's side
 * (top right for a dealer across, bottom left for one on the viewer's side). A stack never
 * covers another or the mazo.
 */

/** The presets: the table's own size, and two bigger ones. */
export const CARD_SIZES = { small: 1, normal: 1.25, big: 1.5 } as const;
export type CardSize = keyof typeof CARD_SIZES;
export const CARD_SCALE_MIN = 1;
export const CARD_SCALE_MAX = 2;
export const CARD_SCALE_STEP = 0.05;

/** A stored scale: a number in range, on a 5% step; anything else is the default. */
export function parseCardScale(raw: unknown): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return CARD_SIZES.small;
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

// A stack of three cards: a card's height (3:2) plus the offsets, about 1.715 widths tall
// and 1.43 wide. Two of them one above the other take 3.5 widths with the winner's lift.
const STACKED_HEIGHT = 3.5;
const STACKED_WIDTH = 2.2;
// Side by side: one stack's height with the winner's lift, above or below the mazo, and both
// widths with a gap between them.
const APART_HEIGHT = 1.8;
const APART_WIDTH = 3.1;
/** How far each stack moves off the column's centre when they sit side by side, in cards. */
export const APART_SHIFT = 0.8;

export interface FeltRoom {
  /** The stacks' area in px. */
  width: number;
  height: number;
  /** Columns of stacks (players along one side). */
  cols: number;
  /** Fewer than three columns: the cards grow into the room (else 3.5rem at most). */
  fit: boolean;
  /** The smallest card, in px. */
  min: number;
  /** One rem in px. */
  rem: number;
  /** The mazo's height in px, for the corner it takes once the stacks move apart. */
  mazo: number;
}

/**
 * The played cards' width in px, and how far each stack moves sideways (0 when they fit one
 * above the other). `scale` 1 is the table's own size, whatever the room.
 */
export function playedCardSize(room: FeltRoom, scale: number): { card: number; shift: number } {
  const height = room.height - 1.75 * room.rem;
  const column = room.width / Math.max(1, room.cols);
  const stacked = Math.min(height / STACKED_HEIGHT, column / STACKED_WIDTH);
  // A full table: 3.5rem, or less on a short window, down to `min` (the felt keeps its room).
  const cap = room.fit ? 8 * room.rem : 3.5 * room.rem;
  const measured = room.width > 0 && room.height > 0;
  const small = measured ? Math.min(Math.max(room.min, stacked), cap) : room.fit ? room.min : cap;
  if (scale <= 1 || room.width <= 0 || room.height <= 0) return { card: small, shift: 0 };
  const apart = Math.min(
    (height - room.mazo - 0.5 * room.rem) / APART_HEIGHT,
    column / APART_WIDTH,
  );
  const card = Math.max(small, Math.min(small * scale, Math.max(stacked, apart)));
  const shift = card > Math.max(small, stacked) + 0.5 ? APART_SHIFT * card : 0;
  return { card, shift };
}
