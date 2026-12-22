/**
 * What this player is doing with their tiles before they play: the rack in the order they
 * like, the tiles put down on the board so far and the cursor that typed letters go to. None
 * of it reaches the server until they play.
 *
 * Every tile keeps its place in the rack while it is on the board, so nothing moves under the
 * finger. The rack can be arranged and tiles tried out while others play too.
 */
import { at, CENTRE, COMODIN, EMPTY, inside, type Placed } from "./board";

export interface RackTile {
  id: number;
  /** Its letter, or `?`. */
  letter: string;
}

/** A tile of the rack on the board; `letter` is what a comodín stands for. */
export interface Down extends Placed {
  id: number;
}

export interface Cursor {
  row: number;
  col: number;
  down: boolean;
}

export class Tray {
  slots = $state.raw<RackTile[]>([]);
  down = $state.raw<Down[]>([]);
  cursor = $state.raw<Cursor | null>(null);
  /** The rack tile picked up with a tap, for the next square tapped. */
  picked = $state<number | null>(null);
  private rows: readonly string[] = [];
  private seat: number | null = null;
  private nextId = 1;

  /** The server's rack and board: what was played goes, what was drawn comes at the end. */
  sync(seat: number | null, rack: readonly string[], rows: readonly string[]): void {
    if (seat !== this.seat) {
      this.seat = seat;
      this.slots = [];
      this.clear();
    }
    this.rows = rows;
    // A tile whose square was taken was just played (or someone else got there first).
    this.down = this.down.filter((d) => at(rows, d.row, d.col) === EMPTY);
    const left = [...rack];
    const keep = new Set<number>();
    // Tiles in the rack are matched before the ones that were on the board.
    const order = [...this.slots].sort((a, b) => Number(this.isDown(a)) - Number(this.isDown(b)));
    for (const slot of order) {
      const i = left.indexOf(slot.letter);
      if (i < 0) continue;
      left.splice(i, 1);
      keep.add(slot.id);
    }
    this.slots = [
      ...this.slots.filter((s) => keep.has(s.id)),
      ...left.map((letter) => ({ id: this.nextId++, letter })),
    ];
    this.down = this.down.filter((d) => keep.has(d.id));
    if (this.picked !== null && !keep.has(this.picked)) this.picked = null;
    const c = this.cursor;
    if (c && at(rows, c.row, c.col) !== EMPTY) this.cursor = null;
  }

  isDown = (slot: RackTile): boolean => this.down.some((d) => d.id === slot.id);

  downAt = (row: number, col: number): Down | undefined =>
    this.down.find((d) => d.row === row && d.col === col);

  private free = (row: number, col: number) =>
    inside(row, col) && at(this.rows, row, col) === EMPTY && !this.downAt(row, col);

  /** Put a tile on a free square (one already there on another moves). */
  put(id: number, row: number, col: number, letter: string): void {
    const slot = this.slots.find((s) => s.id === id);
    if (!slot || !this.free(row, col)) return;
    const comodin = slot.letter === COMODIN;
    this.down = [...this.down.filter((d) => d.id !== id), { id, row, col, letter, comodin }];
    this.picked = null;
    if (this.cursor?.row === row && this.cursor.col === col) this.advance();
  }

  /** Back to the rack. */
  take(id: number): void {
    this.down = this.down.filter((d) => d.id !== id);
  }

  /** Every tile back to the rack. */
  clear(): void {
    this.down = [];
    this.cursor = null;
    this.picked = null;
  }

  /** The last tile put down back to the rack, and the cursor on its square. */
  undo(): void {
    const last = this.down.at(-1);
    if (!last) return;
    this.take(last.id);
    this.cursor = { row: last.row, col: last.col, down: this.cursor?.down ?? this.vertical() };
  }

  /** Move a rack tile to another place in it. */
  move(id: number, to: number): void {
    const from = this.slots.findIndex((s) => s.id === id);
    if (from < 0) return;
    const slots = [...this.slots];
    const [slot] = slots.splice(from, 1);
    slots.splice(to, 0, slot);
    this.slots = slots;
  }

  shuffle(random: () => number = Math.random): void {
    const slots = [...this.slots];
    for (let i = slots.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }
    this.slots = slots;
  }

  // --- the cursor ---------------------------------------------------------------------------

  /** Whether the tiles put down go down (one alone: across). */
  private vertical = () => this.down.length > 1 && this.down[0].col === this.down[1].col;

  /** Point at a free square: again on the same one turns it. It starts along the word there. */
  point(row: number, col: number): void {
    if (!this.free(row, col)) return;
    const c = this.cursor;
    if (c?.row === row && c.col === col) {
      this.cursor = { row, col, down: !c.down };
      return;
    }
    const tile = (r: number, k: number) => at(this.rows, r, k) !== EMPTY || !!this.downAt(r, k);
    const beside = tile(row, col - 1) || tile(row, col + 1);
    const over = tile(row - 1, col) || tile(row + 1, col);
    this.cursor = { row, col, down: this.vertical() || (over && !beside) };
  }

  /** The arrow keys: turn first, then move over the taken squares. */
  arrow(rows: number, cols: number): void {
    const c = this.cursor;
    if (!c) {
      this.start();
      return;
    }
    const down = rows !== 0;
    if (down !== c.down) this.cursor = { ...c, down };
    else this.step(rows, cols);
  }

  /** The cursor on the first free square at the sun or after it. */
  start(): void {
    let col = CENTRE;
    while (inside(CENTRE, col) && !this.free(CENTRE, col)) col++;
    this.cursor = inside(CENTRE, col) ? { row: CENTRE, col, down: false } : null;
  }

  private step(rows: number, cols: number, stay = true): void {
    const c = this.cursor!;
    let [row, col] = [c.row + rows, c.col + cols];
    while (inside(row, col) && !this.free(row, col)) [row, col] = [row + rows, col + cols];
    if (inside(row, col)) this.cursor = { row, col, down: c.down };
    else if (!stay) this.cursor = null;
  }

  private advance(): void {
    const { down } = this.cursor!;
    this.step(down ? 1 : 0, down ? 0 : 1, false);
  }

  /** A letter typed: its tile goes to the cursor, or a comodín for it. */
  type(letter: string): boolean {
    if (!this.cursor) {
      if (this.down.length) return false;
      this.start();
    }
    const here = (x: string) => this.slots.find((s) => s.letter === x && !this.isDown(s));
    const slot = here(letter) ?? here(COMODIN);
    if (!slot || !this.cursor) return false;
    this.put(slot.id, this.cursor.row, this.cursor.col, letter);
    return true;
  }
}
