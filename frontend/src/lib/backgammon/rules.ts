/**
 * Backgammon's moves in the browser: which checkers can move while a turn is being chosen, and
 * the lessons' answers. The engine (`backend/app/backgammon/board.py`) checks every turn again;
 * `turns.json` keeps the two equal (`rules.test.ts`, `tests/backgammon/test_shared.py`).
 *
 * As there, a player's checkers are counted by their own numbers: 1 to 24 on the points, 0 borne
 * off and 25 on the bar. Rules cited as (B3.5) are in docs/reglamento-backgammon.md.
 */
export type Checkers = readonly number[];
export interface Position {
  mine: Checkers;
  theirs: Checkers;
}
/** A checker moved by one die: from `start` to `start - die`, or off the board. */
export interface Move {
  start: number;
  die: number;
}

export const OFF = 0;
export const BAR = 25;
export const HOME = 6;
export const CHECKERS = 15;

/** The checkers on these points; the ones left out are borne off. */
export function side(points: Readonly<Record<number, number>>): Checkers {
  const out = Array<number>(BAR + 1).fill(0);
  for (const [point, n] of Object.entries(points)) out[Number(point)] = n;
  out[OFF] += CHECKERS - out.reduce((a, b) => a + b);
  return out;
}
export const START = side({ 24: 2, 13: 5, 8: 3, 6: 5 }); // (B2.1)

export const endOf = ({ start, die }: Move): number => Math.max(OFF, start - die);
export const pips = (checkers: Checkers): number =>
  checkers.reduce((sum, n, point) => sum + n * point, 0);
const highest = (checkers: Checkers): number => checkers.findLastIndex((n, point) => point && n);

/** Whether the rules let a checker make this one move, never mind the other dice. */
export function canMove({ mine, theirs }: Position, { start, die }: Move): boolean {
  if (!mine[start] || (mine[BAR] && start !== BAR)) return false; // (B4.2)
  const end = start - die;
  if (end > OFF) return theirs[BAR - end] < 2; // (B3.3)
  const last = highest(mine);
  return last <= HOME && (end === OFF || start === last); // (B5.1) to (B5.3)
}

export const hits = ({ theirs }: Position, move: Move): boolean =>
  endOf(move) > OFF && theirs[BAR - endOf(move)] === 1;

/** The board once that checker has moved; one alone where it lands goes to the bar (B4.1). */
export function after(at: Position, move: Move): Position {
  const [mine, theirs] = [[...at.mine], [...at.theirs]];
  mine[move.start]--;
  mine[endOf(move)]++;
  if (hits(at, move)) {
    theirs[BAR - endOf(move)]--;
    theirs[BAR]++;
  }
  return { mine, theirs };
}

/** The moves a roll gives: one per die, four with a double (B3.4). */
export const toPlay = ([a, b]: readonly number[]): number[] => (a === b ? [a, a, a, a] : [a, b]);

export function without(dice: readonly number[], die: number): number[] {
  const i = dice.indexOf(die);
  return dice.filter((_, k) => k !== i);
}

function singles(at: Position, die: number): Move[] {
  const held = at.mine.flatMap((n, point) => (point && n ? [point] : [])).reverse();
  return (at.mine[BAR] ? [BAR] : held)
    .map((start) => ({ start, die }))
    .filter((move) => canMove(at, move));
}

/** How many of these dice can be played, at best. */
function most(at: Position, dice: readonly number[]): number {
  let best = 0;
  for (const die of new Set(dice)) {
    const rest = without(dice, die);
    for (const move of singles(at, die)) {
      best = Math.max(best, 1 + (rest.length ? most(after(at, move), rest) : 0));
      if (best === dice.length) return best;
    }
  }
  return best;
}

/** The moves that can come next: the ones that leave as many dice playable as there can be
 * (B3.5), and the higher die if only one can (B3.6). */
export function legal(at: Position, dice: readonly number[]): Move[] {
  const total = most(at, dice);
  const out: Move[] = [];
  for (const die of [...new Set(dice)].sort((a, b) => b - a)) {
    const rest = without(dice, die);
    out.push(...singles(at, die).filter((m) => 1 + most(after(at, m), rest) === total));
    if (out.length && total === 1) break;
  }
  return total ? out : [];
}

/** Where the checker on `start` can get to, with one die or with several, and how. The way with
 * the fewest dice comes first; then the one that hits. */
export function reach(at: Position, dice: readonly number[], start: number): Map<number, Move[]> {
  const found = new Map<number, Move[]>();
  let paths: { at: Position; dice: readonly number[]; on: number; path: Move[]; hit: boolean }[] = [
    { at, dice, on: start, path: [], hit: false },
  ];
  while (paths.length) {
    paths = paths
      .flatMap((p) =>
        legal(p.at, p.dice)
          .filter((m) => m.start === p.on)
          .map((m) => ({
            at: after(p.at, m),
            dice: without(p.dice, m.die),
            on: endOf(m),
            path: [...p.path, m],
            hit: p.hit || hits(p.at, m),
          })),
      )
      .sort((a, b) => Number(b.hit) - Number(a.hit));
    for (const p of paths) if (!found.has(p.on)) found.set(p.on, p.path);
    paths = paths.filter((p) => p.on !== OFF);
  }
  return found;
}

/** What a partida won by bearing everything off is worth, by where the loser is (B6). */
export function worthOf(loser: Checkers): 1 | 2 | 3 {
  if (loser[OFF]) return 1;
  return loser.some((n, point) => n && point >= BAR - HOME) ? 3 : 2;
}
