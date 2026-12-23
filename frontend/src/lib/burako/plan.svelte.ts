/**
 * What this seat is about to do, before it is sent: the tiles picked in the hand and what they
 * make. Tiles are kept by their key, since every tile is there twice.
 */
import { CANASTA, read, sortTiles } from "./rules";
import { tileKeys, type BurakoView, type Tile } from "./types";

/** A key without which copy of the tile it is. */
const faceOf = (key: string) => key.slice(0, key.lastIndexOf("-"));

export class Plan {
  /** Keys of the tiles picked, in the order they were. */
  picked = $state<string[]>([]);
  /** How the hand is sorted. */
  by = $state<"color" | "number">("color");
  #view: () => BurakoView;

  constructor(view: () => BurakoView) {
    this.#view = view;
  }

  readonly hand = $derived.by(() => {
    const tiles = sortTiles(this.#view().my_tiles as Tile[], this.by);
    const keys = tileKeys(tiles);
    return tiles.map((tile, i) => ({ tile, key: keys[i] }));
  });
  readonly selected = $derived(
    this.picked.flatMap((k) => this.hand.filter((c) => c.key === k).map((c) => c.tile)),
  );
  readonly side = $derived.by(() => {
    const view = this.#view();
    const me = view.me;
    return me === null || me === undefined ? null : (view.sides[view.seats[me].team] ?? null);
  });

  /** What the picked tiles would do. */
  readonly reading = $derived(
    read(
      this.selected,
      (this.side?.melds ?? []).map((m) => m.tiles as Tile[]),
    ),
  );
  /** Where the "Bajar" button puts them: a new juego, or the only one they fit; null: nowhere. */
  readonly target = $derived.by((): { meld: number | null } | null => {
    if (this.reading.fresh) return { meld: null };
    return this.reading.onto.length === 1 ? { meld: this.reading.onto[0] } : null;
  });

  /**
   * Whether putting the picked tiles on `meld` (null: a new juego) leaves enough to go on: with
   * the muerto taken and no canasta, two tiles have to stay (U8.3).
   */
  leavesEnough = (meld: number | null): boolean => {
    const side = this.side;
    if (!side) return false;
    if (this.hand.length - this.picked.length >= 2 || !side.muerto || side.canastas > 0)
      return true;
    const before = meld === null ? 0 : side.melds[meld].tiles.length;
    return before + this.picked.length >= CANASTA;
  };

  isPicked = (key: string) => this.picked.includes(key);

  toggle(key: string): void {
    this.picked = this.isPicked(key) ? this.picked.filter((k) => k !== key) : [...this.picked, key];
  }

  #had = new Map<string, number>(); // how many of each tile the hand held

  /**
   * After the hand changed: the picks that left it are gone. Two equal tiles share a face, so
   * when one of them left, the other isn't taken for it.
   */
  prune(): void {
    const have = new Map<string, number>();
    for (const c of this.hand) have.set(faceOf(c.key), (have.get(faceOf(c.key)) ?? 0) + 1);
    const kept = this.picked.filter((k) => {
      const now = have.get(faceOf(k)) ?? 0;
      return this.hand.some((c) => c.key === k) && now >= (this.#had.get(faceOf(k)) ?? 0);
    });
    if (kept.length < this.picked.length) this.picked = kept;
    this.#had = have;
  }

  clear(): void {
    this.picked = [];
  }
}
