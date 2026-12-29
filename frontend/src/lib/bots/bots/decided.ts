/**
 * When the mano is decided, so that no bot bets on one it has lost nor folds one it has won
 * (docs/adr/2026-12-28-bots-know-when-the-mano-is-decided.md). It acts on the legal moves a bot
 * is told (`observeTeam`), so it holds for every bot, whatever it learned or draws at random:
 *
 * - **Lost,** by what everybody at the table can see (`lost`): no truco nor raise, and no quiero
 *   to one unless saying no would end the partido. A bot whose own cards can't win may still
 *   bluff while its rivals can't know it.
 * - **Won,** by what the bot itself knows (`sure`): no "no quiero" to a truco, and no mazo.
 * - **An envido won** the same way (`highestTanto`): no "no quiero" to it.
 *
 * `results` has who won each of the `rondas` closed: a team, or 2 for a parda. `us` is my team
 * and `mano` the mano's. Ranks go from 1 to 14; 0 is no card.
 */

import { ENVIDO, SUIT } from "../sim/cards.ts";

const PARDA = 2;
const OPEN = -1;

/** Who has won the mano with these rondas closed (7.6), or -1. */
function winner(results: ArrayLike<number>, rondas: number, mano: number): number {
  const [a, b, c] = [results[0], results[1], results[2]];
  if (rondas >= 2) {
    if (a === PARDA && b !== PARDA) return b;
    if (a !== PARDA && (b === PARDA || b === a)) return a;
  }
  if (rondas < 3) return OPEN;
  if (c !== PARDA) return c;
  return a === PARDA ? mano : a;
}

/** `results` with one more ronda, `ours` against `theirs`. */
function closed(
  results: ArrayLike<number>,
  rondas: number,
  us: number,
  ours: number,
  theirs: number,
): number[] {
  const last = ours > theirs ? us : ours < theirs ? 1 - us : PARDA;
  // Spelled out: this runs at every decision of every training partido.
  if (rondas === 0) return [last];
  return rondas === 1 ? [results[0], last] : [results[0], results[1], last];
}

/**
 * Whether my side has lost whatever it plays. `ours`: the best rank it has on the table or could
 * still play this ronda (with a seat still to play, the highest that nobody has played yet).
 * `theirs`: the rivals' best on the table.
 */
export function lost(
  results: ArrayLike<number>,
  rondas: number,
  us: number,
  mano: number,
  ours: number,
  theirs: number,
): boolean {
  if (!theirs) return false;
  return winner(closed(results, rondas, us, ours, theirs), rondas + 1, mano) === 1 - us;
}

/** Whether all these ranks are below `rank`. */
function below(ranks: readonly number[], rank: number): boolean {
  for (let i = 0; i < ranks.length; i++) if (ranks[i] >= rank) return false;
  return true;
}

/**
 * Whether some way to play my cards wins against anything the rivals may hold. `now`: the ranks
 * I can still play this ronda; `later`: the ones that wait for the next. `ours` and `theirs`:
 * each side's best on the table. `left`: whether a rival is still to play this ronda. `unseen`:
 * the best ranks the rivals may hold, strongest first; each beats me in one ronda only.
 */
export function sure(
  results: ArrayLike<number>,
  rondas: number,
  us: number,
  mano: number,
  now: readonly number[],
  later: readonly number[],
  ours: number,
  theirs: number,
  left: boolean,
  unseen: readonly number[],
): boolean {
  // Nearly always no, and seen at once: with a card for every ronda left that beats all of mine,
  // they win every one, and with them the mano.
  const beats = unseen[2 - rondas];
  if (left && beats > ours && below(now, beats) && below(later, beats)) return false;
  /** Whether my card `i` of `now` (-1: none) wins, their best this ronda being `unseen[j]`, or
   * nothing better than what they have on the table (-1). */
  const holds = (i: number, j: number): boolean => {
    const mine = Math.max(ours, i < 0 ? 0 : now[i]);
    const after = closed(results, rondas, us, mine, Math.max(theirs, j < 0 ? 0 : unseen[j]));
    const won = winner(after, rondas + 1, mano);
    if (won !== OPEN) return won === us;
    const rest = [...now.filter((_, k) => k !== i), ...later];
    const others = unseen.filter((_, k) => k !== j);
    return !!rest.length && sure(after, rondas + 1, us, mano, rest, [], 0, 0, true, others);
  };
  for (let i = now.length ? 0 : -1; i < now.length; i++) {
    let all = true;
    for (let j = left ? 0 : -1; all && j < (left ? unseen.length : 0); j++) all = holds(i, j);
    if (all && (!left || holds(i, -1))) return true;
  }
  return false;
}

/** The highest tanto (11.1) that a hand could make with cards not in `known`, by card. */
export function highestTanto(known: ArrayLike<number>): number {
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
