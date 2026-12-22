/**
 * Solitario español: the Klondike solitaire played with the Spanish deck. A pure engine with no
 * UI: a deal from a seed, the legal moves and what each one leaves (docs/reglamento-solitario.md,
 * whose rules the code cites as `(S3.1)`). States are never changed: a move returns a new one.
 *
 * A card is an int, `value * 4 + suit`, where the value is its place in the suit from 0 (the
 * as) to the rey: a deck of 40 has no ochos or nueves, so there the sota follows the siete (S1.2).
 */
import { SUITS, type Suit } from "../cards.ts";
import { Rng } from "@juegos/lab/rng";

export type Card = number;
export type DeckSize = 40 | 48;
export type DrawSize = 1 | 3;

export interface Options {
  deck: DeckSize;
  /** How many cards each turn of the mazo shows (S5.1). */
  draw: DrawSize;
}

export const DEFAULT_OPTIONS: Options = { deck: 40, draw: 1 };
export const COLUMNS = 7;

export interface Column {
  cards: readonly Card[];
  /** How many of them, from the bottom, are still face down. */
  down: number;
}

export interface State {
  options: Options;
  /** The mazo, face down: the next card is the last one. */
  stock: readonly Card[];
  /** The pozo, face up: only the last card can be played (S5.2). */
  waste: readonly Card[];
  /** How many cards each suit's pila holds, in SUITS' order (S4.1). */
  piles: readonly number[];
  columns: readonly Column[];
}

/** Where a card is taken from: the pozo, a suit's pila, or a column from its `index`-th card on. */
export type Source =
  | { from: "waste" }
  | { from: "pile"; suit: number }
  | { from: "column"; column: number; index: number };
export type Target = { to: "pile" } | { to: "column"; column: number };
/** Turning the mazo (over again once it is empty), or taking cards from one place to another. */
export type Move = { kind: "draw" } | { kind: "move"; source: Source; target: Target };

const NUMBERS_40 = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
const NUMBERS_48 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export const numbersOf = (deck: DeckSize) => (deck === 40 ? NUMBERS_40 : NUMBERS_48);
export const suitIndex = (card: Card) => card & 3;
export const valueOf = (card: Card) => card >> 2;
export const cardOf = (value: number, suit: number): Card => value * 4 + suit;
/** The rey's value: the last of its suit. */
export const topValue = (deck: DeckSize) => deck / 4 - 1;

/** The number and suit printed on a card. */
export function face(card: Card, deck: DeckSize): { number: number; suit: Suit } {
  return { number: numbersOf(deck)[valueOf(card)], suit: SUITS[suitIndex(card)] };
}

/** The deal of a seed (S2): columns of 1 to 7 cards, only the last one face up, the rest the mazo. */
export function deal(options: Options, seed: number): State {
  const cards = Array.from({ length: options.deck }, (_, i) => i);
  new Rng(seed).shuffle(cards);
  const columns: Column[] = [];
  let at = 0;
  for (let i = 0; i < COLUMNS; i++) {
    columns.push({ cards: cards.slice(at, at + i + 1), down: i });
    at += i + 1;
  }
  return { options, stock: cards.slice(at), waste: [], piles: [0, 0, 0, 0], columns };
}

/** Whether `card` can sit on `on` in a column: one less, of any other suit (S3.1). */
export const stacks = (card: Card, on: Card) =>
  valueOf(card) === valueOf(on) - 1 && suitIndex(card) !== suitIndex(on);

/** Whether a column takes `card`: on its last card, or a rey if it is empty (S3.1, S3.4). */
export function columnTakes(state: State, column: number, card: Card): boolean {
  const { cards } = state.columns[column];
  return cards.length
    ? stacks(card, cards[cards.length - 1])
    : valueOf(card) === topValue(state.options.deck);
}

/** Whether `card` is the next one of its suit's pila (S4.1). */
export const pileTakes = (state: State, card: Card) =>
  state.piles[suitIndex(card)] === valueOf(card);

/** The cards a source holds, bottom first; none if nothing can be taken there. */
export function taken(state: State, s: Source): readonly Card[] {
  if (s.from === "waste") return state.waste.slice(-1);
  if (s.from === "pile") {
    const n = state.piles[s.suit] ?? 0;
    return n ? [cardOf(n - 1, s.suit)] : [];
  }
  const column = state.columns[s.column];
  if (!column || !(s.index >= column.down)) return [];
  return column.cards.slice(s.index);
}

/** The state after a move, or null if the rules don't allow it. */
export function apply(state: State, move: Move): State | null {
  if (move.kind === "draw") return turnStock(state);
  const { source, target } = move;
  const cards = taken(state, source);
  if (!cards.length) return null;
  if (target.to === "pile") {
    if (source.from === "pile" || cards.length > 1 || !pileTakes(state, cards[0])) return null;
  } else {
    if (!state.columns[target.column] || !columnTakes(state, target.column, cards[0])) return null;
    if (source.from === "column" && source.column === target.column) return null;
  }

  const piles = [...state.piles];
  const columns = [...state.columns];
  let waste = state.waste;
  if (source.from === "waste") waste = waste.slice(0, -1);
  else if (source.from === "pile") piles[source.suit]--;
  else {
    const left = columns[source.column].cards.slice(0, source.index);
    // The card left on top is turned face up (S3.3).
    const down = Math.min(columns[source.column].down, Math.max(0, left.length - 1));
    columns[source.column] = { cards: left, down };
  }
  if (target.to === "pile") piles[suitIndex(cards[0])]++;
  else {
    const on = columns[target.column];
    columns[target.column] = { cards: [...on.cards, ...cards], down: on.down };
  }
  return { ...state, waste, piles, columns };
}

/** Turns one or three cards of the mazo onto the pozo; an empty mazo is the pozo turned over (S5). */
function turnStock(state: State): State | null {
  const { stock, waste, options } = state;
  if (stock.length) {
    const n = Math.min(options.draw, stock.length);
    const turned = stock.slice(-n).reverse();
    return { ...state, stock: stock.slice(0, -n), waste: [...waste, ...turned] };
  }
  if (!waste.length) return null;
  return { ...state, stock: [...waste].reverse(), waste: [] };
}

/** Every suit is in its pila (S6.1). */
export const isWon = (state: State) => state.piles.every((n) => n === state.options.deck / 4);

/** Where the cards of a source can go, the pila first and an empty column last. */
export function targetsOf(state: State, source: Source): Target[] {
  const cards = taken(state, source);
  if (!cards.length) return [];
  const all: Target[] = [
    { to: "pile" },
    ...state.columns.map((_, column) => ({ to: "column", column }) as const),
  ];
  const empty = (x: Target) => x.to === "column" && !state.columns[x.column].cards.length;
  return all
    .filter((target) => apply(state, { kind: "move", source, target }) !== null)
    .sort((a, b) => Number(empty(a)) - Number(empty(b)));
}

/**
 * Where a tap takes the cards of a source (S3.6): the first of its targets, leaving out a
 * column of one rey moved to an empty one, which changes nothing.
 */
export function tapTarget(state: State, source: Source): Target | null {
  const wholeColumn = source.from === "column" && source.index === 0;
  const useful = targetsOf(state, source).filter(
    (x) => x.to === "pile" || !wholeColumn || state.columns[x.column].cards.length > 0,
  );
  return useful[0] ?? null;
}

/** The mazo's cards that some turn of it would show, with the turns it takes to see each. */
function* turns(state: State): Generator<State> {
  let s = state;
  const seen = new Set<number>();
  // Turning goes around: stop once the mazo is where it already was.
  while (!seen.has(s.stock.length)) {
    seen.add(s.stock.length);
    yield s;
    const next = turnStock(s);
    if (!next) return;
    s = next;
  }
}

/** Rearrangements of the face-up cards looked at before taking for granted that one helps. */
const REARRANGED = 300;

/**
 * Whether some card can still be turned over, go up to its pila or be played from the pozo,
 * now or after moving face-up cards around the columns (S6.2). Moving the same cards back and
 * forth isn't getting anywhere, and there is nearly always a card that can do that.
 */
export function canAdvance(state: State): boolean {
  const key = (s: State) =>
    s.columns
      .map((c) => c.cards.join())
      .sort()
      .join("/");
  const seen = new Set([key(state)]);
  const open = [state];
  for (let s = open.pop(); s; s = open.pop()) {
    if (seen.size > REARRANGED) return true;
    for (const turned of turns(s)) if (targetsOf(turned, { from: "waste" }).length) return true;
    for (const [column, { cards, down }] of s.columns.entries())
      for (let index = down; index < cards.length; index++) {
        const source: Source = { from: "column", column, index };
        for (const target of targetsOf(s, source)) {
          if (target.to === "pile" || (index === down && down > 0)) return true;
          const next = apply(s, { kind: "move", source, target })!;
          if (seen.has(key(next))) continue;
          seen.add(key(next));
          open.push(next);
        }
      }
  }
  return false;
}

/**
 * The moves that finish the solitaire by themselves once every card of the columns is face up:
 * each one to its pila, turning the mazo when none can go. Null when that doesn't finish it.
 */
export function finishing(state: State): Move[] | null {
  if (isWon(state) || state.columns.some((c) => c.down > 0)) return null;
  const moves: Move[] = [];
  let s = state;
  const toPile = (source: Source): boolean => {
    const move: Move = { kind: "move", source, target: { to: "pile" } };
    const next = apply(s, move);
    if (!next) return false;
    moves.push(move);
    s = next;
    return true;
  };
  let idle = 0; // turns of the mazo since a card last went up
  while (!isWon(s)) {
    const moved =
      s.columns.some((c, column) =>
        toPile({ from: "column", column, index: c.cards.length - 1 }),
      ) || toPile({ from: "waste" });
    if (moved) {
      idle = 0;
      continue;
    }
    const next = turnStock(s);
    if (!next || idle > s.stock.length + s.waste.length + 1) return null;
    moves.push({ kind: "draw" });
    s = next;
    idle++;
  }
  return moves;
}
