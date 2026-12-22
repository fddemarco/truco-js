/**
 * Where each tile of the line lies on the felt. The salida sits at the origin and the line
 * grows from it both ways: to the right and, at the edge, down and back; to the left and up,
 * the same turned half a circle. So a tile never moves once it is down, whichever end grows,
 * and the two halves never meet. Lengths are in halves of a tile (a tile is 1 × 2). Doubles
 * lie across the line (D5.1).
 */
import { isDouble, type Side, type Tile } from "./types";

export interface Placed {
  /** The centre. */
  x: number;
  y: number;
  /** Lying sideways: 2 wide, 1 high. */
  flat: boolean;
  /** The number at the left (flat) or at the top, and the other. */
  first: number;
  second: number;
}

export interface Layout {
  tiles: Placed[];
  /** Around the tiles and the next place at each end. */
  box: { left: number; top: number; right: number; bottom: number };
  /** Where `tile` would lie at an end. */
  at(side: Side, tile: Tile): Placed;
}

/** From a row of the line to the next: a corner's own height, less the half in each. */
const ROW = 2;
/** What a tile along the row needs so a corner still fits after it. */
const ROOM = 3;

/** One half of the line, from the salida outwards, as if it grew to the right and down. */
class Arm {
  private dir = 1; // where the row goes: 1 right, -1 left
  private y = 0;
  private corner = false; // the last tile turned: `x` is its centre, else the row's edge

  constructor(
    private x: number,
    private readonly reach: number,
  ) {}

  /** Lay a tile with its number `joined` against the end. */
  put(joined: number, open: number): Placed {
    const { dir, x, y, corner } = this;
    const across = joined === open;
    const along = (centre: number, edge: number): Placed => {
      this.x = edge;
      this.corner = false;
      const [first, second] = dir > 0 ? [joined, open] : [open, joined];
      return { x: centre, y, flat: true, first, second };
    };
    // Under a corner: its joined half below the corner's, or a double centred there.
    if (corner) return across ? along(x, x + dir) : along(x + dir / 2, x + dir * 1.5);
    if (across) {
      this.x = x + dir;
      return { x: x + dir / 2, y, flat: false, first: joined, second: open };
    }
    if (this.reach - dir * x >= ROOM) return along(x + dir, x + dir * 2);
    this.x = x + dir / 2;
    this.y = y + ROW;
    this.dir = -dir;
    this.corner = true;
    return { x: x + dir / 2, y: y + 0.5, flat: false, first: joined, second: open };
  }

  copy(): Arm {
    return Object.assign(new Arm(this.x, this.reach), this);
  }
}

const turned = (p: Placed): Placed => ({
  x: 0 - p.x,
  y: 0 - p.y,
  flat: p.flat,
  first: p.second,
  second: p.first,
});

/** `line` from left to right, its salida at `first`; `reach`: how far a row goes each way. */
export function layoutLine(line: readonly Tile[], first: number, reach: number): Layout {
  const salida = line[first];
  if (!salida) {
    const at = (_: Side, { a, b }: Tile): Placed => ({
      x: 0,
      y: 0,
      flat: a !== b,
      first: a,
      second: b,
    });
    return { tiles: [], box: boxOf([at("derecha", { a: 0, b: 1 })]), at };
  }
  const edge = isDouble(salida) ? 0.5 : 1;
  const arms = { derecha: new Arm(edge, reach), izquierda: new Arm(edge, reach) };
  const right = line.slice(first + 1).map((t) => arms.derecha.put(t.a, t.b));
  const left = line
    .slice(0, first)
    .reverse()
    .map((t) => turned(arms.izquierda.put(t.b, t.a)));
  const start = { x: 0, y: 0, flat: !isDouble(salida), first: salida.a, second: salida.b };
  const tiles = [...left.reverse(), start, ...right];
  const ends = { izquierda: line[0].a, derecha: line[line.length - 1].b };
  const at = (side: Side, tile: Tile): Placed => {
    const joined = ends[side];
    const placed = arms[side].copy().put(joined, tile.a === joined ? tile.b : tile.a);
    return side === "derecha" ? placed : turned(placed);
  };
  // Room for the next tile, a double or not, so choosing one doesn't move the table.
  const next = (["izquierda", "derecha"] as const).flatMap((side) =>
    [ends[side], (ends[side] + 1) % 7].map((other) => at(side, { a: ends[side], b: other })),
  );
  return { tiles, box: boxOf([...tiles, ...next]), at };
}

function boxOf(tiles: Placed[]): Layout["box"] {
  const half = (long: boolean) => (long ? 1 : 0.5);
  return {
    left: Math.min(...tiles.map((t) => t.x - half(t.flat))),
    right: Math.max(...tiles.map((t) => t.x + half(t.flat))),
    top: Math.min(...tiles.map((t) => t.y - half(!t.flat))),
    bottom: Math.max(...tiles.map((t) => t.y + half(!t.flat))),
  };
}

/** The size of half a tile that fits the box in a felt of this size. */
export const unitFor = ({ box }: Layout, width: number, height: number, max: number) =>
  Math.min(max, width / (box.right - box.left), height / (box.bottom - box.top));

/** A long line, a double every four tiles: what a hand's line grows to. */
const LONG: Tile[] = Array.from({ length: 21 }, (_, i) => ({ a: 1, b: i % 4 === 2 ? 1 : 2 }));

/** How far the rows go in a felt of this shape: what keeps a long line's tiles biggest. */
export function reachFor(width: number, height: number): number {
  let best = 4;
  let unit = 0;
  for (let reach = 4; reach <= 16; reach++) {
    const fits = unitFor(layoutLine(LONG, 10, reach), width, height, Infinity);
    if (fits > unit) [best, unit] = [reach, fits];
  }
  return best;
}
