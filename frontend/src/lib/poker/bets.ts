/** How much to bet: sizes from the pot, and any amount brought to what the rules allow
 * (docs/reglamento-poker.md, H5). `to` is always what the seat has in front afterwards. */
import { CHIP, type PokerOptions } from "./types";

export interface Spot {
  options: PokerOptions;
  /** What this seat has in front already, this street. */
  bet: number;
  /** Everything in the middle, the bets in front too. */
  pot: number;
}

/** `to` within the limits, in whole chips; close to all-in it stays below it. */
export function fit(to: number, { min_to, max_to }: PokerOptions): number {
  const [min, max] = [min_to ?? 0, max_to ?? 0];
  if (to >= max) return max;
  return Math.min(max, Math.max(min, Math.round(to / CHIP) * CHIP));
}

/** A bet of a share of the pot; over a bet, the call goes in first. */
export function ofPot({ options, bet, pot }: Spot, share: number): number {
  const { call } = options;
  return fit(bet + call + share * (pot + call), options);
}

export const canBet = (options: PokerOptions | null | undefined): boolean =>
  options?.max_to !== null && options?.max_to !== undefined;

/** A step of the slider: `value` (0 to 1) to chips, finer for the small bets. */
export function fromSlider(value: number, options: PokerOptions): number {
  const [min, max] = [options.min_to ?? 0, options.max_to ?? 0];
  return fit(min + (max - min) * value ** 2, options);
}

export function toSlider(to: number, options: PokerOptions): number {
  const [min, max] = [options.min_to ?? 0, options.max_to ?? 0];
  return max > min ? Math.sqrt(Math.max(0, to - min) / (max - min)) : 1;
}
