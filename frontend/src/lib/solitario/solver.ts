/**
 * Looks for a way to win from a position, knowing every card, the face-down ones too. The app
 * deals only solitaires it finds a way through (S2.3), and gives hints from it (S7.2).
 *
 * A best-first search over the positions, each written as a few short strings (a character per
 * card), so making one and telling it from another is cheap. The mazo and the pozo are one
 * string and a place in it: turning it costs nothing, so a move of the search is always a card
 * going somewhere, and `solve` puts the turns back in the way it returns.
 */
import {
  apply,
  canAdvance,
  COLUMNS,
  isWon,
  type Move,
  type Source,
  type State,
  type Target,
} from "./game.ts";

export type Outcome =
  | { kind: "won"; moves: Move[] }
  /** Every position was looked at: it can't be won. */
  | { kind: "lost" }
  /** The search ran out of positions to look at. */
  | { kind: "unknown" };

const BASE = 48; // the characters start at "0", so a position prints readably
const char = (card: number) => String.fromCharCode(BASE + card);
const at = (s: string, i: number) => s.charCodeAt(i) - BASE;
const last = (s: string) => s.charCodeAt(s.length - 1) - BASE;

interface Node {
  /** Each column's face-down cards and its face-up ones. */
  down: string[];
  up: string[];
  piles: number[];
  /** The pozo from its first card, then the mazo from the next one to turn. */
  talon: string;
  /** How many of those are in the pozo. */
  shown: number;
  parent: Node | null;
  /** The move that made it: the mazo's turns before it are worked out from `shownBefore`. */
  source: Source | null;
  target: Target | null;
  shownBefore: number;
  depth: number;
  score: number;
}

/** A small binary heap, lowest score first. */
class Heap {
  private readonly xs: Node[] = [];
  get size() {
    return this.xs.length;
  }
  push(n: Node) {
    const { xs } = this;
    let i = xs.push(n) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (xs[p].score <= n.score) break;
      xs[i] = xs[p];
      i = p;
    }
    xs[i] = n;
  }
  pop(): Node {
    const { xs } = this;
    const top = xs[0];
    const n = xs.pop()!;
    const size = xs.length;
    if (!size) return top;
    let i = 0;
    for (;;) {
      let c = 2 * i + 1;
      if (c >= size) break;
      if (c + 1 < size && xs[c + 1].score < xs[c].score) c++;
      if (xs[c].score >= n.score) break;
      xs[i] = xs[c];
      i = c;
    }
    xs[i] = n;
    return top;
  }
}

/** Solves `state`, looking at `limit` positions at most. */
export function solve(state: State, limit = 20000): Outcome {
  const suitSize = state.options.deck / 4;
  const draw = state.options.draw;

  // The places of the talon whose card some turn shows, from `shown` cards in the pozo (S5).
  const reachable = (length: number, shown: number): number[] => {
    const out = new Set<number>();
    for (let i = shown; ; i = Math.min(i + draw, length)) {
      if (i > 0) out.add(i);
      if (i >= length) break;
    }
    for (let i = Math.min(draw, length); i > 0; i = Math.min(i + draw, length)) {
      out.add(i);
      if (i >= length) break;
    }
    return [...out];
  };

  // Two positions are the same with their columns in any order, and with the pozo anywhere
  // that shows the same cards.
  const key = (n: Node): string => {
    const columns = n.up.map((up, i) => `${n.down[i]}.${up}`).sort();
    const phase = n.shown === n.talon.length ? 0 : n.shown % draw === 0 ? 0 : n.shown;
    return `${n.piles.join()}/${phase}/${n.talon}/${columns.join("/")}`;
  };

  // Lower is closer: cards still to go up, face-down ones first, and what buries a lower card.
  const score = (n: Node): number => {
    let total = 0;
    for (const p of n.piles) total += (suitSize - p) * 4;
    for (let i = 0; i < COLUMNS; i++) {
      const all = n.down[i];
      total += all.length * 6;
      for (let a = 0; a < all.length; a++)
        for (let b = a + 1; b < all.length; b++)
          if ((at(all, a) & 3) === (at(all, b) & 3) && at(all, a) < at(all, b)) total += 3;
    }
    return total + n.talon.length * 2 + n.depth;
  };

  const start: Node = {
    down: state.columns.map((c) => c.cards.slice(0, c.down).map(char).join("")),
    up: state.columns.map((c) => c.cards.slice(c.down).map(char).join("")),
    piles: [...state.piles],
    talon: [...state.waste, ...[...state.stock].reverse()].map(char).join(""),
    shown: state.waste.length,
    parent: null,
    source: null,
    target: null,
    shownBefore: 0,
    depth: 0,
    score: 0,
  };

  const seen = new Set<string>([key(start)]);
  const open = new Heap();
  open.push(start);
  let looked = 0;

  while (open.size) {
    const n = open.pop();
    if (n.piles.every((p) => p === suitSize)) return { kind: "won", moves: path(state, n) };
    if (++looked > limit) return { kind: "unknown" };

    const add = (source: Source, target: Target, cards: string, shown = n.shown) => {
      const next: Node = {
        down: n.down,
        up: n.up,
        piles: n.piles,
        talon: n.talon,
        shown: n.shown,
        parent: n,
        source,
        target,
        shownBefore: shown,
        depth: n.depth + 1,
        score: 0,
      };
      if (source.from === "waste") {
        next.talon = n.talon.slice(0, shown - 1) + n.talon.slice(shown);
        next.shown = shown - 1;
      } else if (source.from === "pile") {
        next.piles = [...n.piles];
        next.piles[source.suit]--;
      } else {
        next.up = [...n.up];
        const left = n.up[source.column].slice(0, -cards.length);
        next.up[source.column] = left;
        const { [source.column]: hidden } = n.down;
        if (!left && hidden) {
          next.down = [...n.down];
          next.down[source.column] = hidden.slice(0, -1);
          next.up[source.column] = hidden.slice(-1);
        }
      }
      if (target.to === "pile") {
        next.piles = [...next.piles];
        next.piles[at(cards, 0) & 3]++;
      } else {
        if (next.up === n.up) next.up = [...n.up];
        next.up[target.column] += cards;
      }
      const k = key(next);
      if (seen.has(k)) return;
      seen.add(k);
      next.score = score(next);
      open.push(next);
    };

    const toPile = (card: number) => n.piles[card & 3] === card >> 2;
    // No card left could want to sit on this one, so putting it up costs nothing.
    const safe = (card: number) => n.piles.every((p) => p >= card >> 2);
    const indexOf = (i: number, from: number) => n.down[i].length + from;

    let forced = false;
    for (let i = 0; i < COLUMNS && !forced; i++) {
      const up = n.up[i];
      if (!up || !toPile(last(up)) || !safe(last(up))) continue;
      const index = indexOf(i, up.length - 1);
      add({ from: "column", column: i, index }, { to: "pile" }, up.slice(-1));
      forced = true;
    }
    if (forced) continue;

    const toColumns = (source: Source, cards: string, shown?: number) => {
      const card = at(cards, 0);
      let emptied = false;
      for (let i = 0; i < COLUMNS; i++) {
        if (source.from === "column" && source.column === i) continue;
        const up = n.up[i];
        if (!up) {
          // One empty column is as good as another, and a rey at the bottom gains nothing.
          if (emptied || card >> 2 !== suitSize - 1) continue;
          if (source.from === "column" && source.index === 0) continue;
          emptied = true;
        } else {
          const on = last(up);
          if (card >> 2 !== (on >> 2) - 1 || (card & 3) === (on & 3)) continue;
        }
        add(source, { to: "column", column: i }, cards, shown);
      }
    };

    for (let i = 0; i < COLUMNS; i++) {
      const up = n.up[i];
      if (!up) continue;
      if (toPile(last(up)))
        add(
          { from: "column", column: i, index: indexOf(i, up.length - 1) },
          { to: "pile" },
          up.slice(-1),
        );
      for (let from = 0; from < up.length; from++)
        toColumns({ from: "column", column: i, index: indexOf(i, from) }, up.slice(from));
    }
    for (const shown of reachable(n.talon.length, n.shown)) {
      const card = n.talon[shown - 1];
      if (toPile(at(card, 0))) add({ from: "waste" }, { to: "pile" }, card, shown);
      toColumns({ from: "waste" }, card, shown);
    }
    for (let suit = 0; suit < 4; suit++)
      if (n.piles[suit] > 1)
        toColumns({ from: "pile", suit }, char((n.piles[suit] - 1) * 4 + suit));
  }
  return { kind: "lost" };
}

/**
 * Whether nothing useful is left to play (S6.2). A card taken back from its pila could still
 * open a way, so it is only said once the search has ruled that out too.
 */
export const isStuck = (state: State): boolean =>
  !isWon(state) && !canAdvance(state) && solve(state, 2000).kind === "lost";

/** The way to a position as the player would play it, with the mazo's turns between moves. */
function path(state: State, end: Node): Move[] {
  const steps: Node[] = [];
  for (let n: Node | null = end; n?.parent; n = n.parent) steps.push(n);
  const moves: Move[] = [];
  let s = state;
  const play = (move: Move) => {
    const next = apply(s, move);
    if (!next) throw new Error("the solver played an illegal move");
    moves.push(move);
    s = next;
  };
  for (const n of steps.reverse()) {
    if (n.source?.from === "waste") while (s.waste.length !== n.shownBefore) play({ kind: "draw" });
    play({ kind: "move", source: n.source!, target: n.target! });
  }
  return moves;
}
