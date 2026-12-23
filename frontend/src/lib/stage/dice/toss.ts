/** How long a throw takes, in seconds at the usual pace. No three.js: the flat tables use it. */

/** Dice into the cup and up with it, a shake, and the cup tipping over. */
export const LIFT_S = 0.75;
export const SHAKE_S = 0.35;
export const TIP_S = 0.18;
/** The longest recorded throw (`throws.json`). */
export const FLIGHT_S = 1.8;
export const TOSS_S = LIFT_S + SHAKE_S + TIP_S + FLIGHT_S;

/** What is left of a throw whose shaking began `since` seconds ago (none: it starts now). */
export const tossLeft = (since: number | null): number =>
  TIP_S + FLIGHT_S + Math.max(0, LIFT_S + SHAKE_S - (since ?? 0));

/**
 * The factor on those times. The recordings look like real dice at the profile's usual speed
 * (animations ×2), so that is 1; where many play, everyone's throws go a little faster.
 */
export function tossPace(pace: number, players: number): number {
  return Math.min(1.4, Math.max(0.4, 2 * pace)) * (players > 3 ? 0.75 : 1);
}
