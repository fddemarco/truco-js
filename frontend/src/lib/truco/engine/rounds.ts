/** Who wins a round and the hand, and the table of ties (7.2, 7.3, 7.6). */
import { rank, type Card } from "./cards.ts";
import { teamOf } from "./seats.ts";

export type Play = [seat: number, card: Card];
/** A team, or null for a tie. */
export type Result = number | null;

/**
 * The team that wins the round, and the seat whose card does: the first to play it, when two
 * partners tie, who leads the next round (7.3).
 */
export function roundWinner(plays: readonly Play[]): { team: Result; seat: number } {
  const best = Math.max(...plays.map(([, card]) => rank(card)));
  const top = plays.filter(([, card]) => rank(card) === best).map(([seat]) => seat);
  const tied = top.some((seat) => teamOf(seat) !== teamOf(top[0]));
  return { team: tied ? null : teamOf(top[0]), seat: top[0] };
}

/** Who wins the hand with these rounds (7.6); null while it isn't decided. */
export function handWinner(results: readonly Result[], openerTeam: number): number | null {
  const [first, second, third] = results;
  if (results.length >= 2) {
    if (first === null && second !== null) return second;
    if (first !== null && (second === null || second === first)) return first;
  }
  if (results.length === 3) return third ?? first ?? openerTeam;
  return null;
}
