/**
 * Checkers' rules in the browser, only for the lessons and the examples of how to play: what they
 * ask and answer is worked out here. At the table the moves come from the server. It knows the
 * same moves as the engine (`backend/app/checkers/board.py`): both are tested on `positions.json`.
 */
import { cellAt, cellNamed, CELLS, colOf, rowOf, SIDE } from "./cells";

/** By cell: 0 is empty, 1 a white piece and 2 a white king; the black ones are negative. */
export type Position = readonly number[];
export type Colour = "white" | "black";
export interface Move {
  path: number[];
  taken: number[];
}

const KINDS = { w: 1, W: 2, b: -1, B: -2 } as const;
/** Where the pieces are, by their cells' names: `w` and `b` of each colour, `W` and `B` checkers. */
export type Placed = Partial<Record<keyof typeof KINDS, string>>;

export const cells = (names: string): number[] =>
  names
    .split(" ")
    .filter(Boolean)
    .map((name) => {
      const cell = cellNamed(name);
      if (cell === null) throw new Error(`no cell ${name}`);
      return cell;
    });

export function position(placed: Placed): Position {
  const out = Array<number>(CELLS).fill(0);
  for (const [kind, names] of Object.entries(placed))
    for (const cell of cells(names)) out[cell] = KINDS[kind as keyof typeof KINDS];
  return out;
}

/** The start of a match (D1.3). */
export const START: Position = position({
  w: "a1 c1 e1 g1 b2 d2 f2 h2 a3 c3 e3 g3",
  b: "b8 d8 f8 h8 a7 c7 e7 g7 b6 d6 f6 h6",
});

const isMan = (piece: number) => Math.abs(piece) === 1;

/** The diagonals a piece moves along from a cell, each with its cells, the nearest first. */
function rays(cell: number, piece: number): number[][] {
  const ways = isMan(piece) ? [-Math.sign(piece)] : [-1, 1];
  return ways.flatMap((down) =>
    [-1, 1].map((right) => {
      const out: number[] = [];
      for (let i = 1; i < SIDE; i++) {
        const next = cellAt(rowOf(cell) + down * i, colOf(cell) + right * i);
        if (next === null) break;
        out.push(next);
      }
      return out;
    }),
  );
}

/** The cells of a ray a piece may stop on: all the free ones, or for a man only the first. */
function free(at: Position, ray: number[], piece: number): number[] {
  const end = ray.findIndex((cell) => at[cell] !== 0);
  return (end < 0 ? ray : ray.slice(0, end)).slice(0, isMan(piece) ? 1 : undefined);
}

function chains(at: Position, piece: number, path: number[], taken: number[]): Move[] {
  const out = rays(path[path.length - 1], piece).flatMap((ray) => {
    const met = ray.findIndex((cell) => at[cell] !== 0);
    const rival = ray[met];
    if (met < 0 || (isMan(piece) && met > 0)) return [];
    if (at[rival] * piece > 0 || taken.includes(rival)) return [];
    return free(at, ray.slice(met + 1), piece).flatMap((to) =>
      chains(at, piece, [...path, to], [...taken, rival]),
    );
  });
  return out.length || !taken.length ? out : [{ path, taken }];
}

/** Every chain of captures (D4.1 to D4.4). */
export const captures = (at: Position, colour: Colour): Move[] =>
  own(at, colour).flatMap((cell) =>
    chains(
      at.map((piece, i) => (i === cell ? 0 : piece)),
      at[cell],
      [cell],
      [],
    ),
  );

const own = (at: Position, colour: Colour) =>
  at.flatMap((piece, cell) => (piece * (colour === "white" ? 1 : -1) > 0 ? [cell] : []));

/** What may be moved when taking is compulsory (D4.5). */
export function lawful(at: Position, colour: Colour): Move[] {
  const all = captures(at, colour);
  if (!all.length)
    return own(at, colour).flatMap((cell) =>
      rays(cell, at[cell]).flatMap((ray) =>
        free(at, ray, at[cell]).map((to) => ({ path: [cell, to], taken: [] })),
      ),
    );
  // As one number: how many it takes, then how many checkers, then whether a king takes.
  const worth = ({ path, taken }: Move) =>
    taken.length * 100 + taken.filter((c) => !isMan(at[c])).length * 2 + +!isMan(at[path[0]]);
  const best = Math.max(...all.map(worth));
  return all.filter((m) => worth(m) === best);
}

/** The position after a move. */
export function after(at: Position, { path, taken }: Move): Position {
  const [from, to] = [path[0], path[path.length - 1]];
  const last = at[from] > 0 ? 0 : SIDE - 1;
  const piece = isMan(at[from]) && rowOf(to) === last ? at[from] * 2 : at[from];
  return at.map((was, cell) =>
    cell === to ? piece : cell === from || taken.includes(cell) ? 0 : was,
  );
}
