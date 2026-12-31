/**
 * What a rival's face gives away: nervous, they let a seña slip, and it can be false
 * (docs/story-mode.md). Only a face: no move of the game, and their bot plays the same.
 *
 * Pure: no DOM, no clock.
 */
import { senaShows } from "$lib/senas/waiting";
import { SENAS, type Sena } from "$lib/avatar/avatar";
import { DECK_SIZE, NUMBER, SUIT, SUITS, tanto } from "$lib/bots/sim/cards";
import type { Rng } from "$lib/bots/sim/rng";
import type { TellChances } from "./tiers";

/** The tanto that a buen envido promises. */
export const GOOD_TANTO = 27;
/** The share of the hands that have something to show (`trueSenas`): a true tell can only come
 * from those, so it is rolled that much more often on them, and a tier's chances hold over all. */
export const CAN_SHOW = 0.791;

/** The señas that are true of a hand, in the sim's cards. */
export function trueSenas(hand: readonly number[]): Sena[] {
  return SENAS.filter((sena) =>
    sena === "sena_12"
      ? tanto(hand[0], hand[1], hand[2]) >= GOOD_TANTO
      : hand.some((c) => senaShows(sena, { number: NUMBER[c], suit: SUITS[SUIT[c]] })),
  );
}

/** Whether a mano has a tell: a false one, or a true one if the hand has any to show. */
export function rollTell({ chance, truth }: TellChances, rng: Rng): "true" | "false" | null {
  const roll = rng.next();
  const lies = chance * (1 - truth);
  if (roll < lies) return "false";
  return roll < lies + (chance * truth) / CAN_SHOW ? "true" : null;
}

/** The seña that slips, or null when a true one was due and the hand has none. A false one is
 * true of another hand, dealt at random, so no seña is a lie more often than the others. */
export function slip(kind: "true" | "false", hand: readonly number[], rng: Rng): Sena | null {
  const mine = trueSenas(hand);
  if (kind === "true") return mine.length ? mine[rng.int(mine.length)] : null;
  const deck = Array.from({ length: DECK_SIZE }, (_, c) => c);
  for (;;) {
    rng.shuffle(deck);
    const other = trueSenas(deck.slice(0, 3)).filter((sena) => !mine.includes(sena));
    if (other.length) return other[rng.int(other.length)];
  }
}
