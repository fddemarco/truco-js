/**
 * What a rival's face gives away: nervous, they let a signal slip, and it can be false
 * (docs/story-mode.md). Only a face: no move of the game, and their bot plays the same.
 *
 * Pure: no DOM, no clock.
 */
import { signalShows } from "$lib/signals/waiting";
import { SIGNALS, type Signal } from "$lib/avatar/avatar";
import { DECK_SIZE, NUMBER, SUIT, SUITS, tally } from "$lib/bots/sim/cards";
import type { Rng } from "$lib/bots/sim/rng";
import type { TellChances } from "./tiers";

/** The tally that a good envido promises. */
export const GOOD_TALLY = 27;
/** The share of the hands that have something to show (`trueSignals`): a true tell can only come
 * from those, so it is rolled that much more often on them, and a tier's chances hold over all. */
export const CAN_SHOW = 0.791;

/** The signals that are true of a hand, in the sim's cards. */
export function trueSignals(hand: readonly number[]): Signal[] {
  return SIGNALS.filter((signal) =>
    signal === "signal_12"
      ? tally(hand[0], hand[1], hand[2]) >= GOOD_TALLY
      : hand.some((c) => signalShows(signal, { number: NUMBER[c], suit: SUITS[SUIT[c]] })),
  );
}

/** Whether a hand has a tell: a false one, or a true one if the hand has any to show. */
export function rollTell({ chance, truth }: TellChances, rng: Rng): "true" | "false" | null {
  const roll = rng.next();
  const lies = chance * (1 - truth);
  if (roll < lies) return "false";
  return roll < lies + (chance * truth) / CAN_SHOW ? "true" : null;
}

/** The signal that slips, or null when a true one was due and the hand has none. A false one is
 * true of another hand, dealt at random, so no signal is a lie more often than the others. */
export function slip(kind: "true" | "false", hand: readonly number[], rng: Rng): Signal | null {
  const mine = trueSignals(hand);
  if (kind === "true") return mine.length ? mine[rng.int(mine.length)] : null;
  const deck = Array.from({ length: DECK_SIZE }, (_, c) => c);
  for (;;) {
    rng.shuffle(deck);
    const other = trueSignals(deck.slice(0, 3)).filter((signal) => !mine.includes(signal));
    if (other.length) return other[rng.int(other.length)];
  }
}
