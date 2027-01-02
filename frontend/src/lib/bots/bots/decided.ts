/**
 * When the hand is decided, so that no bot bets on one it has lost nor folds one it has won
 * (docs/adr/2026-12-28-bots-know-when-the-hand-is-decided.md). It acts on the legal moves a bot
 * is told (`observeTeam`), so it holds for every bot, whatever it learned or draws at random:
 *
 * - **Lost,** by what everybody at the table can see (`lost`): no truco nor raise, and no quiero
 *   to one unless saying no would end the match. A bot whose own cards can't win may still
 *   bluff while its rivals can't know it.
 * - **Won,** by what the bot itself knows (`sure`): no "no quiero" to a truco, and no deck.
 * - **An envido won** the same way (`highestTally`): no "no quiero" to it.
 *
 * `results` has who won each of the `rounds` closed: a team, or 2 for a tie. `us` is my team
 * and `hand` the hand's. Ranks go from 1 to 14; 0 is no card.
 */

import { ENVIDO, SUIT } from "../sim/cards.ts";

const TIE = 2;
const OPEN = -1;

/** Who has won the hand with these rounds closed (7.6), or -1. */
function winner(results: ArrayLike<number>, rounds: number, opener: number): number {
  const [a, b, c] = [results[0], results[1], results[2]];
  if (rounds >= 2) {
    if (a === TIE && b !== TIE) return b;
    if (a !== TIE && (b === TIE || b === a)) return a;
  }
  if (rounds < 3) return OPEN;
  if (c !== TIE) return c;
  return a === TIE ? opener : a;
}

/** `results` with one more round, `ours` against `theirs`. */
function closed(
  results: ArrayLike<number>,
  rounds: number,
  us: number,
  ours: number,
  theirs: number,
): number[] {
  const last = ours > theirs ? us : ours < theirs ? 1 - us : TIE;
  // Spelled out: this runs at every decision of every training match.
  if (rounds === 0) return [last];
  return rounds === 1 ? [results[0], last] : [results[0], results[1], last];
}

/**
 * Whether my side has lost whatever it plays. `ours`: the best rank it has on the table or could
 * still play this round (with a seat still to play, the highest that nobody has played yet).
 * `theirs`: the rivals' best on the table.
 */
export function lost(
  results: ArrayLike<number>,
  rounds: number,
  us: number,
  opener: number,
  ours: number,
  theirs: number,
): boolean {
  if (!theirs) return false;
  return winner(closed(results, rounds, us, ours, theirs), rounds + 1, opener) === 1 - us;
}

/** Whether all these ranks are below `rank`. */
function below(ranks: readonly number[], rank: number): boolean {
  for (let i = 0; i < ranks.length; i++) if (ranks[i] >= rank) return false;
  return true;
}

/**
 * Whether some way to play my cards wins against anything the rivals may hold. `now`: the ranks
 * I can still play this round; `later`: the ones that wait for the next. `ours` and `theirs`:
 * each side's best on the table. `left`: whether a rival is still to play this round. `unseen`:
 * the best ranks the rivals may hold, strongest first; each beats me in one round only.
 */
export function sure(
  results: ArrayLike<number>,
  rounds: number,
  us: number,
  opener: number,
  now: readonly number[],
  later: readonly number[],
  ours: number,
  theirs: number,
  left: boolean,
  unseen: readonly number[],
): boolean {
  // Nearly always no, and seen at once: with a card for every round left that beats all of mine,
  // they win every one, and with them the hand.
  const beats = unseen[2 - rounds];
  if (left && beats > ours && below(now, beats) && below(later, beats)) return false;
  /** Whether my card `i` of `now` (-1: none) wins, their best this round being `unseen[j]`, or
   * nothing better than what they have on the table (-1). */
  const holds = (i: number, j: number): boolean => {
    const mine = Math.max(ours, i < 0 ? 0 : now[i]);
    const after = closed(results, rounds, us, mine, Math.max(theirs, j < 0 ? 0 : unseen[j]));
    const won = winner(after, rounds + 1, opener);
    if (won !== OPEN) return won === us;
    const rest = [...now.filter((_, k) => k !== i), ...later];
    const others = unseen.filter((_, k) => k !== j);
    return !!rest.length && sure(after, rounds + 1, us, opener, rest, [], 0, 0, true, others);
  };
  for (let i = now.length ? 0 : -1; i < now.length; i++) {
    let all = true;
    for (let j = left ? 0 : -1; all && j < (left ? unseen.length : 0); j++) all = holds(i, j);
    if (all && (!left || holds(i, -1))) return true;
  }
  return false;
}

/** The highest tally (11.1) that a hand could make with cards not in `known`, by card. */
export function highestTally(known: ArrayLike<number>): number {
  const first = [-1, -1, -1, -1];
  const second = [-1, -1, -1, -1];
  for (let c = 0; c < known.length; c++) {
    if (known[c]) continue;
    const s = SUIT[c];
    if (ENVIDO[c] > first[s]) {
      second[s] = first[s];
      first[s] = ENVIDO[c];
    } else second[s] = Math.max(second[s], ENVIDO[c]);
  }
  let best = Math.max(...first);
  for (let s = 0; s < 4; s++) if (second[s] >= 0) best = Math.max(best, 20 + first[s] + second[s]);
  return best;
}
