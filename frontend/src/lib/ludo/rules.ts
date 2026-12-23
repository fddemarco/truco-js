/**
 * Ludo's rules for moving a token, for the lessons and the examples (docs/reglamento-ludo.md).
 * At the table the server decides: `backend/app/ludo/`. `cases.json`, tables with what each
 * token can do, keeps the two equal (`tests/ludo/test_shared.py` and `rules.test.ts`).
 *
 * A token's place is its step, the same count for every colour: 0 in its casa, 1 on its salida,
 * up to 51 on the shared track, 52 to 56 on its recta final and 57 on the meta.
 */
export const TRACK = 52;
export const ARM = 13;
export const CASA = 0;
export const SALIDA = 1;
export const LAST = 51;
export const META = 57;
/** Squares from a salida to its star (L1.4). */
export const STAR = 8;

/** Who plays from an arm of the board, and its tokens' steps. */
export interface Side {
  arm: number;
  tokens: readonly number[];
}

/** The track's square under a token of `arm`, or null off the track. */
export const square = (arm: number, step: number): number | null =>
  step >= SALIDA && step <= LAST ? (arm * ARM + step - 1) % TRACK : null;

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
  barreras = true,
): number | null {
  const step = sides[seat].tokens[token];
  if (step === CASA) return die === 6 ? SALIDA : null; // (L3.2, L5.3)
  const end = step + die;
  if (end > META) return null; // (L6.2)
  for (let s = step + 1; barreras && s <= end; s++) if (blocked(sides, seat, s)) return null;
  return end;
}

/** The rivals' tokens that one of `seat`'s stopping at `end` sends home (L4). */
export function eaten(sides: readonly Side[], seat: number, end: number) {
  const here = square(sides[seat].arm, end);
  return here === null || isSafe(here) ? [] : rivalsOn(sides, seat, end);
}
