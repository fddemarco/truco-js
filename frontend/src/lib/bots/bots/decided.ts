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
  const out = Array.from({ length: rondas }, (_, i) => results[i]);
  out.push(ours > theirs ? us : ours < theirs ? 1 - us : PARDA);
  return out;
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

/**
 * Whether some way to play my cards wins against anything the rivals may hold. `now`: the ranks
 * I can still play this ronda; `later`: the ones that wait for the next. `ours`: my side's best on
 * the table. `theirs`: the best the rivals have there or could still play this ronda. `unseen`:
 * the best they could play in the next ones.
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
  unseen: number,
): boolean {
  for (let i = now.length ? 0 : -1; i < now.length; i++) {
    const after = closed(results, rondas, us, Math.max(ours, i < 0 ? 0 : now[i]), theirs);
    const won = winner(after, rondas + 1, mano);
    if (won === us) return true;
    if (won !== OPEN || rondas === 2) continue;
    const rest = [...now.filter((_, k) => k !== i), ...later];
    if (rest.length && sure(after, rondas + 1, us, mano, rest, [], 0, unseen, unseen)) return true;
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
