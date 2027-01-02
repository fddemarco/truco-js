/**
 * Chinchón's rules, for the table (`../engine/`), the bots and the lab: a port of `backend/app/chinchon/game.py` (the spec) on
 * the card ids of `melds.ts`. Kept equal to the Python engine by `sim.test.ts`, which replays
 * the games `make golden` records. Plain Node TypeScript: relative imports only.
 *
 * Rules cited as (C6.1) are in docs/rulebook-chinchon.md.
 */

import {
  arrange,
  deck,
  isChinchon,
  isJoker,
  layDown,
  order,
  type Arrangement,
  type DeckSize,
  type LaidDown,
  type Order,
} from "./melds.ts";

export const HAND_SIZE = 7; // (C3.1)
export const MAX_CUT = 5; // loose points a cut allows (C6.1)
export const MINUS_TEN = -10; // (C7.2)

export type Config = {
  players: number;
  deck: DeckSize;
  limit: number;
  minusTen: boolean;
  rejoin: boolean;
  /** Played with conga's jokers (K1.1). */
  congaJokers?: boolean;
};
export const DEFAULT_CONFIG: Config = {
  players: 2,
  deck: 50,
  limit: 100,
  minusTen: true,
  rejoin: false,
};

export type Source = "stock" | "pile";
/** `draw` from a `source`, `discard` a `card`, or `cut` putting `card` face down. */
export type Move =
  | { kind: "draw"; source: Source }
  | { kind: "discard"; card: number }
  | { kind: "cut"; card: number };

export const DRAW = 0;
export const DISCARD = 1;
export const OVER = 2;

/** Shuffles cards in place: the rebuilt stock (C7.4). */
export type Shuffle = (cards: number[]) => void;

/** One hand, from the deal to the count (C3 to C7), among the seats still in. Conga's
 * (`lib/conga/engine/game.ts`) changes how it opens, who may cut and when cards are laid off. */
export class Hand {
  readonly config: Config;
  readonly numbers: Order;
  readonly seats: number[];
  readonly dealer: number;
  stock: number[];
  pile: number[];
  /** Each seat's cards; empty for a seat out of the game. */
  hands: number[][];
  /** The cards each seat took from the pile and still holds: all saw them taken. */
  known: number[][];
  /** How many cards each seat drew from the stock this hand. */
  draws: number[];
  toAct: number;
  phase = DRAW;
  /** The card just taken from the pile (C4.3), or -1. */
  taken = -1;
  rebuilt = false;
  cutter = -1;
  chinchon = false;
  laid: (LaidDown | undefined)[];
  /** The count by seat; null for a seat out of the game. */
  points: (number | null)[];

  /** `deck` is the shuffled deck, dealt from its end like the backend's. */
  constructor(config: Config, seats: number[], dealer: number, shuffled: readonly number[]) {
    this.config = config;
    this.numbers = order(config.deck);
    this.seats = seats;
    this.dealer = dealer;
    this.stock = [...shuffled];
    this.hands = Array.from({ length: config.players }, () => []);
    this.known = Array.from({ length: config.players }, () => []);
    this.draws = new Array(config.players).fill(0);
    this.laid = new Array(config.players).fill(undefined);
    this.points = new Array(config.players).fill(null);
    let seat = dealer;
    for (let i = 0; i < HAND_SIZE * seats.length; i++) {
      seat = this.after(seat); // one at a time (C3.1)
      this.hands[seat].push(this.stock.pop()!);
    }
    this.pile = [];
    this.toAct = this.after(dealer);
    this.open();
  }

  /** The first pile (C3.1). */
  protected open(): void {
    this.pile.push(this.stock.pop()!);
  }

  /** Whether cards may be laid off on the others' melds (C6.3). */
  protected get laysOff(): boolean {
    return true;
  }

  /** The next seat still in the game (C3.3). */
  after(seat: number): number {
    const i = this.seats.indexOf(seat);
    if (i < 0) return this.seats.find((s) => s > seat) ?? this.seats[0];
    return this.seats[(i + 1) % this.seats.length];
  }

  get finished(): boolean {
    return this.phase === OVER;
  }

  /** A joker never goes to the pile (C4.4), nor the card just taken from it (C4.3). */
  canThrow(card: number): boolean {
    return !isJoker(card) && card !== this.taken;
  }

  /** How `seat` would lay down putting `card` face down, if that cut is allowed (C6.1). */
  cutWith(seat: number, card: number): Arrangement | null {
    if (seat !== this.toAct || this.phase !== DISCARD) return null;
    const hand = this.hands[seat];
    if (!hand.includes(card) || isJoker(card)) return null;
    const laid = arrange(
      hand.filter((c) => c !== card),
      this.numbers,
    );
    return laid.points <= MAX_CUT ? laid : null;
  }

  legal(seat: number): Move[] {
    if (seat !== this.toAct || this.finished) return [];
    if (this.phase === DRAW) {
      return [
        { kind: "draw", source: "stock" },
        { kind: "draw", source: "pile" },
      ];
    }
    const hand = this.hands[seat];
    const moves: Move[] = [];
    for (const c of hand) if (this.canThrow(c)) moves.push({ kind: "discard", card: c });
    for (const c of hand) if (this.cutWith(seat, c)) moves.push({ kind: "cut", card: c });
    return moves;
  }

  /** `shuffle`: how the pile is shuffled if it has to be the stock again. */
  play(seat: number, move: Move, shuffle: Shuffle): void {
    if (this.finished) throw new Error("the hand is over");
    if (seat !== this.toAct) throw new Error("not your turn");
    if (move.kind === "draw") this.draw(seat, move.source);
    else if (move.kind === "discard") this.throw(seat, move.card, shuffle);
    else this.cut(seat, move.card);
  }

  private draw(seat: number, source: Source): void {
    if (this.phase !== DRAW) throw new Error("you already drew");
    let card: number;
    if (source === "pile") {
      card = this.pile.pop()!;
      this.taken = card;
      this.known[seat].push(card);
    } else {
      card = this.stock.pop()!; // never empty: the hand ends when it runs out
      this.taken = -1;
      this.draws[seat]++;
    }
    this.hands[seat].push(card);
    this.phase = DISCARD;
  }

  /** The pile but its top card, shuffled, becomes the stock, once (C7.4). */
  private rebuild(shuffle: Shuffle): boolean {
    if (this.rebuilt || this.pile.length < 2) return false;
    this.rebuilt = true;
    this.stock = this.pile.slice(0, -1);
    this.pile = this.pile.slice(-1);
    shuffle(this.stock);
    return true;
  }

  private throw(seat: number, card: number, shuffle: Shuffle): void {
    if (this.phase !== DISCARD) throw new Error("draw a card first");
    const hand = this.hands[seat];
    const i = hand.indexOf(card);
    if (i < 0) throw new Error("you don't have that card");
    if (!this.canThrow(card)) throw new Error("that card can't be thrown"); // (C4.3, C4.4)
    hand.splice(i, 1);
    const k = this.known[seat].indexOf(card);
    if (k >= 0) this.known[seat].splice(k, 1);
    this.pile.push(card);
    this.taken = -1;
    this.phase = DRAW;
    this.toAct = this.after(seat);
    if (!this.stock.length && !this.rebuild(shuffle)) this.close(-1); // the stock ran out again (C7.4)
  }

  private cut(seat: number, card: number): void {
    if (this.phase !== DISCARD) throw new Error("draw a card first");
    let laid = this.cutWith(seat, card);
    if (!laid) throw new Error("too many points left to cut"); // (C6.1)
    const hand = this.hands[seat];
    hand.splice(hand.indexOf(card), 1); // face down (C6.2)
    this.cutter = seat;
    this.chinchon = isChinchon(hand, this.numbers);
    if (this.chinchon) laid = { melds: [[...hand]], loose: [], points: 0 };
    this.laid[seat] = {
      melds: laid.melds.map((m) => [...m]),
      laidOff: [],
      loose: [...laid.loose],
      points: laid.points,
    };
    this.close(seat);
  }

  /** Everyone lays down, in order from the cutter's next (C6.3) or, with no cut, from the seat
   * to draw (C7.4); then the count (C7). */
  private close(cutter: number): void {
    const table = cutter >= 0 ? this.laid[cutter]!.melds.map((m) => [...m]) : [];
    let seat = cutter >= 0 ? this.after(cutter) : this.toAct;
    for (let i = 0; i < this.seats.length; i++) {
      if (seat !== cutter)
        this.laid[seat] = layDown(this.hands[seat], this.laysOff ? table : [], this.numbers);
      seat = this.after(seat);
    }
    for (const s of this.seats) this.points[s] = this.laid[s]!.points;
    if (cutter >= 0 && !this.laid[cutter]!.loose.length) {
      this.points[cutter] = this.config.minusTen ? MINUS_TEN : 0; // (C7.2, C7.3)
    }
    this.toAct = -1;
    this.phase = OVER;
  }
}

/** Hands until one player is left (C8, C9). */
export class Match {
  readonly config: Config;
  dealer: number;
  scores: number[];
  out = new Set<number>();
  rejoined = new Set<number>();
  hand: Hand | null = null;
  /** How many were dealt. */
  hands = 0;
  winner = -1;
  private closed = false;

  /** `dealer`: the first hand's, drawn (C3.2). */
  constructor(config: Config, dealer: number) {
    this.config = config;
    this.dealer = dealer;
    this.scores = new Array(config.players).fill(0);
  }

  get finished(): boolean {
    return this.winner >= 0;
  }

  get seatsIn(): number[] {
    const seats: number[] = [];
    for (let s = 0; s < this.config.players; s++) if (!this.out.has(s)) seats.push(s);
    return seats;
  }

  /** The next hand on a shuffled deck (a permutation of `newDeck(config)`); the next seat still
   * in deals (C3.2). */
  deal(shuffled: readonly number[]): Hand {
    if (this.finished) throw new Error("the match is over");
    const seats = this.seatsIn;
    if (this.hand) {
      if (!this.hand.finished) throw new Error("the hand is still being played");
      this.dealer = seats.find((s) => s > this.dealer) ?? seats[0];
    } else if (this.out.has(this.dealer)) this.dealer = seats[0];
    this.hand = this.newHand(seats, shuffled);
    this.hands++;
    this.closed = false;
    return this.hand;
  }

  protected newHand(seats: number[], shuffled: readonly number[]): Hand {
    return new Hand(this.config, seats, this.dealer, shuffled);
  }

  /** Add a finished hand's count: who is out, who rejoins, who won (C7 to C9). Answers who passed
   * the limit in it, and which of them came back. */
  close(): { busted: number[]; back: number[] } {
    const hand = this.hand;
    if (!hand || !hand.finished) throw new Error("no finished hand to close");
    if (this.closed) return { busted: [], back: [] };
    this.closed = true;
    for (const s of hand.seats) this.scores[s] += hand.points[s]!;
    if (hand.chinchon && hand.cutter >= 0) {
      this.winner = hand.cutter; // (C7.3)
      return { busted: [], back: [] };
    }
    const before = this.seatsIn;
    const busted = before.filter((s) => this.scores[s] > this.config.limit); // (C8.1)
    for (const s of busted) this.out.add(s);
    const left = this.seatsIn;
    if (!left.length) {
      // Everyone passed in the same hand: the fewest points, then the cutter (C9.2).
      const low = Math.min(...before.map((s) => this.scores[s]));
      const tied = before.filter((s) => this.scores[s] === low);
      this.winner = tied.includes(hand.cutter) ? hand.cutter : tied[0];
      return { busted, back: [] };
    }
    const back: number[] = [];
    if (this.config.rejoin && left.length >= 2) {
      // (C8.2)
      const top = Math.max(...left.map((s) => this.scores[s]));
      for (const s of busted) {
        if (this.rejoined.has(s)) continue;
        this.rejoined.add(s);
        this.out.delete(s);
        this.scores[s] = top;
        back.push(s);
      }
    }
    if (this.seatsIn.length === 1) this.winner = this.seatsIn[0]; // (C9.1)
    return { busted, back };
  }
}

/** The cards of the config's deck, in the backend's order. */
export const newDeck = (config: Config) => deck(config.deck, config.congaJokers);
