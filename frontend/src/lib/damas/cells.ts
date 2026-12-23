/**
 * The 64 cells of the board, as numbers row by row from the top left as the white player (who
 * sits at the bottom) sees them, the backend's too: 0 is a8, 7 is h8, 56 is a1 and 63 is h1.
 */
export const SIDE = 8;
export const CELLS = SIDE * SIDE;

const FILES = "abcdefgh";

export const rowOf = (cell: number) => Math.floor(cell / SIDE);
export const colOf = (cell: number) => cell % SIDE;
/** The cell at a row and a column, or null off the board. */
export const cellAt = (row: number, col: number): number | null =>
  row >= 0 && row < SIDE && col >= 0 && col < SIDE ? row * SIDE + col : null;

/** The dark squares: a1 is one of them. */
export const isDark = (cell: number) => (rowOf(cell) + colOf(cell)) % 2 === 1;

export const fileOf = (cell: number) => FILES[colOf(cell)];
export const rankOf = (cell: number) => String(SIDE - rowOf(cell));
export const cellName = (cell: number) => fileOf(cell) + rankOf(cell);
/** The cell a name says ("e4"), or null. */
export const cellNamed = (name: string): number | null =>
  /^[a-h][1-8]$/.test(name) ? (SIDE - Number(name[1])) * SIDE + FILES.indexOf(name[0]) : null;

/** The board turned for the other player: the cell drawn at this place, and back. */
export const turnedCell = (cell: number, flipped: boolean) => (flipped ? CELLS - 1 - cell : cell);
