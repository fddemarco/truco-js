/**
 * The calls: envido (cap. 11, Annex B), truco (cap. 12) and flor, and what a tally or a flor is
 * worth. What each call pays is in `scoring.ts`.
 *
 * Flor is a table rule, not in the rulebook (1.6), on with `Scoring.flor`. Three cards of one suit
 * are worth 20 plus their envido values. The rules are the usual ones (docs/truco-variants.md):
 * - It must be sung before its player does anything else: on their first turn, or sooner when an
 *   envido or a truco is sung. It voids the envido of the hand, even one already sung.
 * - No rival has one: 3 points for each flor of the team.
 * - A rival has one too, and answers: no quiero gives 4; contraflor plays 6 for the best flor, 4 if
 *   refused; contraflor al resto plays a falta envido plus 3 for each flor in the hand, 4 if
 *   refused, or 6 after a contraflor. That settles every flor of the hand.
 * - A tie goes to whoever is closer to the opener, as in the envido (11.6).
 * The table knows the cards, so a flor can't be hidden or made up, in either mode.
 */
import { envidoValue, SUITS, type Card } from "./cards.ts";
import { teamOf } from "./seats.ts";

export const ENVIDO_CALLS = ["envido", "real_envido", "falta_envido"] as const;
export const TRUCO_CALLS = ["truco", "retruco", "vale_cuatro"] as const;
export const FLOR_CALLS = ["flor", "contraflor", "contraflor_al_resto"] as const;
export type EnvidoCall = (typeof ENVIDO_CALLS)[number];
export type TrucoCall = (typeof TRUCO_CALLS)[number];
export type FlorCall = (typeof FLOR_CALLS)[number];

const among =
  <T extends string>(calls: readonly T[]) =>
  (kind: string): kind is T =>
    (calls as readonly string[]).includes(kind);
export const isEnvido = among(ENVIDO_CALLS);
export const isTruco = among(TRUCO_CALLS);
export const isFlor = among(FLOR_CALLS);

/** Annex B.2: the only ways to sing the envido. */
export const ENVIDO_CHAINS: readonly (readonly EnvidoCall[])[] = [
  ["envido"],
  ["falta_envido"],
  ["real_envido"],
  ["envido", "envido"],
  ["envido", "falta_envido"],
  ["envido", "real_envido"],
  ["real_envido", "falta_envido"],
  ["envido", "envido", "falta_envido"],
  ["envido", "envido", "real_envido"],
  ["envido", "real_envido", "falta_envido"],
  ["envido", "envido", "real_envido", "falta_envido"],
];
const SUNG = new Set(ENVIDO_CHAINS.map((chain) => chain.join()));
export const isEnvidoChain = (calls: readonly string[]): boolean => SUNG.has(calls.join());

/** The two cards of a suit that add up the most, or the best one (1.6, 11.1). */
export function tally(cards: readonly Card[]): number {
  return Math.max(...provableTallies(cards));
}

/** What these cards can show exactly (11.7): any one of them, or 20 and two of a suit. */
export function provableTallies(cards: readonly Card[]): Set<number> {
  const out = new Set(cards.map(envidoValue));
  cards.forEach((a, i) => {
    for (const b of cards.slice(i + 1))
      if (a.suit === b.suit) out.add(20 + envidoValue(a) + envidoValue(b));
  });
  return out;
}

const range = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => from + i);
export const DECLARATIONS: readonly number[] = [...range(0, 8), ...range(20, 34)];

/**
 * What each player would say at the table, from the opener, and who wins (11.4-11.6). Whoever's
 * team leads stays silent. The others say their tally if it beats the best so far, or "son
 * buenas" (null). A player who stayed silent speaks when the turn comes round again with their
 * team behind, so the winner is the real best. A tally that was kept quiet isn't in it.
 */
export function saidInOrder(
  order: readonly number[],
  tallies: ReadonlyMap<number, number>,
): { said: Map<number, number | null>; winner: number } {
  const worth = (seat: number) => tallies.get(seat)!;
  const beats = (seat: number, best: number) =>
    worth(seat) !== worth(best)
      ? worth(seat) > worth(best)
      : order.indexOf(seat) < order.indexOf(best);
  let winner = order[0];
  const said = new Map<number, number | null>([[winner, worth(winner)]]);
  for (let spoke = true; spoke;) {
    spoke = false;
    for (const seat of order) {
      if (said.has(seat) || teamOf(seat) === teamOf(winner)) continue;
      spoke = true;
      const better = beats(seat, winner);
      said.set(seat, better ? worth(seat) : null);
      if (better) winner = seat;
    }
  }
  return { said, winner };
}

/** Three cards or more of one suit: 20 and the three best envido values of it. */
export function florValue(cards: readonly Card[]): number | null {
  for (const suit of SUITS) {
    const same = cards.filter((c) => c.suit === suit).map(envidoValue);
    if (same.length < 3) continue;
    const best = same.sort((a, b) => b - a).slice(0, 3);
    return 20 + best[0] + best[1] + best[2];
  }
  return null;
}
