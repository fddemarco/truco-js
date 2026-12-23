/** How big tiles are drawn so that all of them fit: the hand's rack, a side's juegos, the pozo. */

/** A tile's height, in tile widths. */
export const TALL = 4 / 3;
const GAP = 2; // px between the tiles of a hand

/**
 * A hand in rows of a rack `width` px wide: as few rows as let the tiles be `least` px wide, at
 * least `rows`, and never wider than `most`.
 */
export function rack(
  count: number,
  width: number,
  most: number,
  least: number,
  rows: number,
): { perRow: number; tile: number; rows: number } {
  const widthFor = (perRow: number) => Math.floor((width - GAP * (perRow - 1)) / perRow);
  let n = rows;
  while (n < 5 && widthFor(Math.ceil(count / n)) < least) n++;
  // Rows are filled evenly, so a long hand doesn't leave one tile alone.
  const perRow = Math.max(1, Math.ceil(count / n));
  return { perRow, tile: Math.max(12, Math.min(most, widthFor(perRow))), rows: n };
}

/** How far each tile of a juego is from the one before, in tile widths: a pierna overlaps. */
export const stepOf = (kind: string) => (kind === "pierna" ? 0.62 : 1);
/** A juego's width, in tile widths. */
export const lengthOf = (kind: string, count: number) => 1 + (count - 1) * stepOf(kind);

const APART = 0.42; // between juegos, across and down, in tile widths

/**
 * The widest tile with which strips of these `lengths` (in tile widths) fill `width` × `height`
 * px, one after the other in rows, up to `most`.
 */
export function fit(
  lengths: readonly number[],
  width: number,
  height: number,
  most: number,
  apart = APART,
): number {
  // The sizes measured are rounded, so up to half a pixel may not be there.
  const room = width - 1;
  for (let tile = most; tile > 11; tile--) {
    let x = 0;
    let rows = 1;
    let fits = true;
    for (const length of lengths) {
      const w = length * tile;
      if (w > room) fits = false;
      if (x > 0 && x + w > room) {
        rows++;
        x = 0;
      }
      x += w + apart * tile;
    }
    if (fits && rows * TALL * tile + (rows - 1) * apart * tile < height) return tile;
  }
  return 11;
}
