/**
 * Ludo's rules for moving a token, for the lessons and the examples (docs/rulebook-ludo.md).
 * At the table the server decides: `backend/app/ludo/`. `cases.json`, tables with what each
 * token can do, keeps the two equal (`tests/ludo/test_shared.py` and `rules.test.ts`).
 *
 * A token's place is its step, the same count for every colour: 0 in its home, 1 on its start,
 * up to 51 on the shared track, 52 to 56 on its home stretch and 57 on the goal.
 */
export const TRACK = 52;
export const ARM = 13;
export const HOME = 0;
export const START = 1;
export const LAST = 51;
export const GOAL = 57;
/** Squares from a start to its star (L1.4). */
export const STAR = 8;

/** Who plays from an arm of the board, and its tokens' steps. */
export interface Side {
  arm: number;
  tokens: readonly number[];
}

/** The track's square under a token of `arm`, or null off the track. */
export const square = (arm: number, step: number): number | null =>
  step >= START && step <= LAST ? (arm * ARM + step - 1) % TRACK : null;

export const isSafe = (at: number): boolean => at % ARM === 0 || at % ARM === STAR;

/** The rivals' tokens on the square of `seat`'s `step`. */
function rivalsOn(sides: readonly Side[], seat: number, step: number) {
  const here = square(sides[seat].arm, step);
  if (here === null) return [];
  return sides.flatMap(({ arm, tokens }, rival) =>
    rival === seat
      ? []
      : tokens.flatMap((s, token) => (square(arm, s) === here ? [{ seat: rival, token }] : [])),
  );
}

/** A rival barrier (L5.1). */
function blocked(sides: readonly Side[], seat: number, step: number): boolean {
  const rivals = rivalsOn(sides, seat, step).map((r) => r.seat);
  return new Set(rivals).size < rivals.length;
}

/** The step the die takes a token to, or null if it can't move. */
export function landing(
  sides: readonly Side[],
  seat: number,
  token: number,
  die: number,
  blockades = true,
): number | null {
  const step = sides[seat].tokens[token];
  if (step === HOME) return die === 6 ? START : null; // (L3.2, L5.3)
  const end = step + die;
  if (end > GOAL) return null; // (L6.2)
  for (let s = step + 1; blockades && s <= end; s++) if (blocked(sides, seat, s)) return null;
  return end;
}

/** The rivals' tokens that one of `seat`'s stopping at `end` sends home (L4). */
export function eaten(sides: readonly Side[], seat: number, end: number) {
  const here = square(sides[seat].arm, end);
  return here === null || isSafe(here) ? [] : rivalsOn(sides, seat, end);
}
