/**
 * The board and the ships as the engine has them (`backend/app/naval/board.py`): what placing a
 * fleet and the lessons need to know before asking the server. The fleets are `fleets.json`,
 * kept equal to Python by `backend/tests/naval/test_shared.py`.
 *
 * A cell is a number, row by row: 0 is A1, 9 is A10, 10 is B1 and 99 is J10.
 */
import fleets from "./fleets.json";
import type { Fleet, Ship, ShipKind } from "./types";

export const SIDE = fleets.side;
export const LENGTH = fleets.lengths as Record<ShipKind, number>;
export const FLEETS = fleets.fleets as Record<Fleet, ShipKind[]>;

export const rowOf = (cell: number) => Math.floor(cell / SIDE);
export const colOf = (cell: number) => cell % SIDE;
export const cellAt = (row: number, col: number): number | null =>
  row >= 0 && row < SIDE && col >= 0 && col < SIDE ? row * SIDE + col : null;

export const LETTERS = "ABCDEFGHIJ";
/** B7, as it is said. */
export const cellName = (cell: number) => `${LETTERS[rowOf(cell)]}${colOf(cell) + 1}`;
export const cellNamed = (name: string) =>
  LETTERS.indexOf(name[0]) * SIDE + Number(name.slice(1)) - 1;

const step = (down: boolean) => (down ? SIDE : 1);

/** The cells of a ship that is on the board. */
export const cellsOf = ({ kind, cell, down }: Ship): number[] =>
  Array.from({ length: LENGTH[kind] }, (_, i) => cell + i * step(down));

/** The ship put so its first cell is there, or as near as the board lets it be whole (N2.2). */
export function onBoard(kind: ShipKind, down: boolean, row: number, col: number): Ship {
  const last = SIDE - LENGTH[kind];
  const clamp = (x: number, max: number) => Math.min(max, Math.max(0, Math.round(x)));
  const at = [clamp(row, down ? last : SIDE - 1), clamp(col, down ? SIDE - 1 : last)];
  return { kind, cell: at[0] * SIDE + at[1], down };
}

/** The cells that touch any of these, by a side or a corner, without them. */
export function halo(cells: readonly number[]): number[] {
  const out = new Set<number>();
  for (const cell of cells)
    for (const r of [-1, 0, 1])
      for (const c of [-1, 0, 1]) {
        const near = cellAt(rowOf(cell) + r, colOf(cell) + c);
        if (near !== null) out.add(near);
      }
  for (const cell of cells) out.delete(cell);
  return [...out];
}

/** Whether `ship` can be there with these others (N2.3, N2.4). */
export function fits(ship: Ship, others: readonly Ship[], touching: boolean): boolean {
  const own = cellsOf(ship);
  const taken = new Set(touching ? own : [...own, ...halo(own)]);
  return !others.some((other) => cellsOf(other).some((cell) => taken.has(cell)));
}

/** Every place a ship of this kind can lie, that way. */
function places(kind: ShipKind, down: boolean): Ship[] {
  const out: Ship[] = [];
  const [rows, cols] = down ? [SIDE - LENGTH[kind] + 1, SIDE] : [SIDE, SIDE - LENGTH[kind] + 1];
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) out.push({ kind, cell: row * SIDE + col, down });
  return out;
}

/** The fleet with ship `i` where it was asked, or in the nearest place it fits, `reach` cells
 * away at most. Null: there is none. */
export function moved(
  ships: readonly Ship[],
  i: number,
  to: Ship,
  touching: boolean,
  reach = Infinity,
): Ship[] | null {
  const others = ships.filter((_, k) => k !== i);
  const far = (ship: Ship) =>
    Math.hypot(rowOf(ship.cell) - rowOf(to.cell), colOf(ship.cell) - colOf(to.cell));
  const best = places(to.kind, to.down)
    .filter((ship) => far(ship) <= reach && fits(ship, others, touching))
    .reduce<Ship | null>((a, b) => (a && far(a) <= far(b) ? a : b), null);
  return best && ships.map((ship, k) => (k === i ? best : ship));
}

/** The fleet with ship `i` turned a quarter around `pivot`, one of its cells. */
export function turned(ships: readonly Ship[], i: number, pivot: number, touching: boolean) {
  const { kind, cell, down } = ships[i];
  const along = (pivot - cell) / step(down);
  const [row, col] = down
    ? [rowOf(pivot), colOf(pivot) - along]
    : [rowOf(pivot) - along, colOf(pivot)];
  return moved(ships, i, onBoard(kind, !down, row, col), touching);
}

/** The fleet with ship `i` one place that way, over whatever is in between. */
export function nudged(
  ships: readonly Ship[],
  i: number,
  [rows, cols]: readonly [number, number],
  touching: boolean,
): Ship[] | null {
  const { kind, cell, down } = ships[i];
  for (let k = 1; k < SIDE; k++) {
    const [row, col] = [rowOf(cell) + rows * k, colOf(cell) + cols * k];
    const to = onBoard(kind, down, row, col);
    if (rowOf(to.cell) !== row || colOf(to.cell) !== col) return null;
    const next = moved(ships, i, to, touching, 0);
    if (next) return next;
  }
  return null;
}

/** A fleet at random, every way it can lie as likely as any other. */
export function drawFleet(
  kinds: readonly ShipKind[],
  touching: boolean,
  random: () => number = Math.random,
): Ship[] {
  for (;;) {
    const ships: Ship[] = [];
    for (const kind of kinds) {
      const all = [...places(kind, false), ...(LENGTH[kind] > 1 ? places(kind, true) : [])];
      const ship = all[Math.floor(random() * all.length)];
      if (!fits(ship, ships, touching)) break;
      ships.push(ship);
    }
    if (ships.length === kinds.length) return ships;
  }
}
