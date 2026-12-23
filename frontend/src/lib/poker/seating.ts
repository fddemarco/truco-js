/**
 * Where everyone sits around the oval, in % of the room the table has: the others in turn
 * order, clockwise from this seat's left (this seat is below the table, with the controls),
 * and the chips in front of each, between their face and the board.
 */
export interface Place {
  x: number;
  y: number;
  betX: number;
  betY: number;
}

const at = (x: number, y: number, betX: number, betY: number): Place => ({ x, y, betX, betY });
const mirror = (p: Place): Place => ({ ...p, x: 100 - p.x, betX: 100 - p.betX });
const both = (...left: Place[]): Place[] => [...left, ...left.toReversed().map(mirror)];

const TALL_TOP = at(50, 10, 50, 25.5);
const TALL_HIGH = at(14, 24, 33, 25);
const TALL_LOW = at(14, 79, 34, 77);
const TALL: Place[][] = [
  [TALL_TOP],
  both(TALL_HIGH),
  [TALL_HIGH, TALL_TOP, mirror(TALL_HIGH)],
  both(TALL_LOW, TALL_HIGH),
  [TALL_LOW, TALL_HIGH, TALL_TOP, mirror(TALL_HIGH), mirror(TALL_LOW)],
];

const WIDE_TOP = at(50, 13, 50, 30);
const WIDE_CORNER = at(23, 17, 32, 32);
const WIDE_SIDE = at(9, 62, 21, 62);
const WIDE: Place[][] = [
  [WIDE_TOP],
  both(WIDE_CORNER),
  [at(9, 45, 21, 45), WIDE_TOP, at(91, 45, 79, 45)],
  both(WIDE_SIDE, WIDE_CORNER),
  [WIDE_SIDE, WIDE_CORNER, WIDE_TOP, mirror(WIDE_CORNER), mirror(WIDE_SIDE)],
];

/** This seat's own chips, at the near edge. */
export const MY_BET = { x: 50, y: 87 };

/** The places of `others` players (a spectator sees them all: six share the places of five). */
export function places(others: number, tall: boolean): Place[] {
  const table = tall ? TALL : WIDE;
  if (others <= table.length) return table[others - 1] ?? [];
  const last = tall ? at(50, 88, 50, 74) : at(50, 88, 50, 72);
  return [last, ...table[table.length - 1]];
}
