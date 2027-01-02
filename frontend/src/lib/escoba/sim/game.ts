/**
 * Escoba de 15's rules, for the table (`../engine/`), the bots and the lab: a port of
 * `backend/app/escoba/game.py` on the truco sim's card ids (`lib/bots/sim/cards.ts`: suit x 10 + number index, the
 * backend's deck order). Kept equal to the Python engine by `sim.test.ts`, which replays the
 * games `make golden` records. Plain Node TypeScript: relative imports only.
 *
 * Rules cited as (E5.2) are in docs/rulebook-escoba-15.md.
 */

import { DECK_SIZE, NUMBER, SUIT } from "../../bots/sim/cards.ts";

export const FIFTEEN = 15;
export const HAND_SIZE = 3;
export const TABLE_SIZE = 4;
export const COIN = 2; // the suit index of coins (sword, club, coin, cup)
export const SEVEN_OF_COINS = COIN * 10 + 6;

/** What a card adds towards 15: its number, jack 8, knight 9, king 10 (E1.2). */
export const VALUE = new Int8Array(DECK_SIZE);
/** A card's seventy value (E8.4). */
export const SEVENTY = new Int8Array(DECK_SIZE);
const SEVENTY_BY_NUMBER: Record<number, number> = {
  7: 21,
  6: 18,
  1: 16,
  5: 15,
  4: 14,
  3: 13,
  2: 12,
};
for (let id = 0; id < DECK_SIZE; id++) {
  const n = NUMBER[id];
  VALUE[id] = n <= 7 ? n : n - 2;
  SEVENTY[id] = SEVENTY_BY_NUMBER[n] ?? 10;
}

export const tableSum = (cards: readonly number[]) => cards.reduce((s, c) => s + VALUE[c], 0);

/** Play `card`, lifting the table cards in `take` (empty: it stays on the table). */
export type Move = { card: number; take: number[] };

/** One team's points of a hand (E8). */
export type Count = {
  cards: number;
  coins: number;
  seven: number;
  seventy: number;
  escobas: number;
  total: number;
};

/** The players of a format and its teams: partners sit across in pairs (E2.1). */
export type Seating = { players: number; teams: number };
export const teamOf = (s: Seating, seat: number) => (s.teams === s.players ? seat : seat % s.teams);

/** Every set of table cards that makes 15 with `card` (E5.2): fewest cards first, and then those
 * with the cards that were on the table before. */
export function captures(card: number, table: readonly number[]): number[][] {
  const need = FIFTEEN - VALUE[card];
  const found: number[][] = [];
  const n = table.length;
  // The first card is the highest bit, so the sets with it come before the ones without.
  for (let mask = (1 << n) - 1; mask > 0; mask--) {
    let sum = 0;
    for (let i = 0; i < n; i++) if (mask & (1 << (n - 1 - i))) sum += VALUE[table[i]];
    if (sum !== need) continue;
    found.push(table.filter((_, i) => mask & (1 << (n - 1 - i))));
  }
  return found.sort((a, b) => a.length - b.length);
}

/** The seventy of some cards: the best of each suit, summed; -1 without every suit (E8.4). */
export function seventy(cards: readonly number[]): number {
  const best = [0, 0, 0, 0];
  for (const c of cards) best[SUIT[c]] = Math.max(best[SUIT[c]], SEVENTY[c]);
  return best.every((b) => b > 0) ? best[0] + best[1] + best[2] + best[3] : -1;
}

/** The one index with strictly the most; -1 on a tie at the top (E8.6) or none present. */
function winner(amounts: readonly number[]): number {
  let best = -1;
  let at = -1;
  let tie = false;
  amounts.forEach((a, i) => {
    if (a < 0) return;
    if (a > best) [best, at, tie] = [a, i, false];
    else if (a === best) tie = true;
  });
  return tie ? -1 : at;
}

/** The points of a hand per team from what each lifted (E8). */
export function count(piles: readonly number[][], escobas: readonly number[]): Count[] {
  const cards = winner(piles.map((p) => p.length)); // (E8.1)
  const coins = winner(piles.map((p) => p.filter((c) => SUIT[c] === COIN).length)); // (E8.2)
  const seven = piles.findIndex((p) => p.includes(SEVEN_OF_COINS)); // (E8.3)
  const sevens = piles.map((p) => p.filter((c) => NUMBER[c] === 7).length);
  // All four sevens take the seventy outright (E8.4).
  const best = sevens.includes(4) ? sevens.indexOf(4) : winner(piles.map((p) => seventy(p)));
  return piles.map((_, t) => {
    const c = {
      cards: +(cards === t),
      coins: +(coins === t),
      seven: +(seven === t),
      seventy: +(best === t),
      escobas: escobas[t],
    };
    return { ...c, total: c.cards + c.coins + c.seven + c.seventy + c.escobas };
  });
}

/** One hand, from a shuffled deck (popped from its end, as the backend deals) to the count. */
export class Hand {
  readonly seating: Seating;
  readonly dealer: number;
  readonly stock: number[];
  readonly hands: number[][];
  table: number[] = [];
  readonly piles: number[][];
  readonly escobas: number[];
  lastTaker = -1;
  toAct = -1;
  result: Count[] | null = null;
  /** Every card lifted, by team, in order: public at the table. */
  readonly lifted: number[][];

  constructor(seating: Seating, dealer: number, deck: readonly number[]) {
    this.seating = seating;
    this.dealer = dealer;
    this.stock = [...deck];
    this.hands = Array.from({ length: seating.players }, () => []);
    this.piles = Array.from({ length: seating.teams }, () => []);
    this.lifted = this.piles;
    this.escobas = new Array(seating.teams).fill(0);
    this.deal();
    for (let i = 0; i < TABLE_SIZE; i++) this.table.push(this.stock.pop()!); // (E3.1)
    this.openingCards();
    this.toAct = this.after(dealer); // the hand plays first (E5.1)
  }

  after(seat: number): number {
    return (seat + 1) % this.seating.players; // the next seat is "to the right" (E3.4)
  }

  /** Three cards each, one at a time, from the dealer's right (E3.1, E3.2). */
  private deal(): void {
    let seat = this.dealer;
    for (let i = 0; i < HAND_SIZE * this.seating.players; i++) {
      seat = this.after(seat);
      this.hands[seat].push(this.stock.pop()!);
    }
  }

  /** The dealer lifts a table of 15 (an escoba) or of 30 (no escoba) (E4). */
  private openingCards(): void {
    const total = tableSum(this.table);
    if (total !== FIFTEEN && total !== 2 * FIFTEEN) return;
    const team = teamOf(this.seating, this.dealer);
    this.piles[team].push(...this.table);
    if (total === FIFTEEN) this.escobas[team]++;
    this.table = [];
    this.lastTaker = this.dealer;
  }

  get finished(): boolean {
    return this.result !== null;
  }

  /** Each card with each set it can lift, or alone when it lifts nothing (E5.2, E5.3). */
  legal(seat: number): Move[] {
    if (seat !== this.toAct) return [];
    const moves: Move[] = [];
    for (const card of this.hands[seat]) {
      const takes = captures(card, this.table);
      if (takes.length) for (const take of takes) moves.push({ card, take });
      else moves.push({ card, take: [] });
    }
    return moves;
  }

  /** Plays a move from `legal` (the caller's job: nothing is checked but the turn). */
  play(seat: number, move: Move): { escoba: boolean } {
    if (seat !== this.toAct) throw new Error(`not seat ${seat}'s turn`);
    const hand = this.hands[seat];
    const at = hand.indexOf(move.card);
    if (at < 0) throw new Error(`seat ${seat} has no card ${move.card}`);
    hand.splice(at, 1);
    const team = teamOf(this.seating, seat);
    let escoba = false;
    if (move.take.length) {
      for (const c of move.take) {
        const i = this.table.indexOf(c);
        if (i < 0) throw new Error(`card ${c} isn't on the table`);
        this.table.splice(i, 1);
      }
      this.piles[team].push(move.card, ...move.take);
      escoba = this.table.length === 0; // (E6.1)
      if (escoba) this.escobas[team]++;
      this.lastTaker = seat;
    } else {
      this.table.push(move.card); // (E5.3)
    }
    this.next(seat);
    return { escoba };
  }

  private next(seat: number): void {
    if (this.hands.some((h) => h.length)) {
      this.toAct = this.after(seat);
      return;
    }
    if (this.stock.length) {
      this.deal(); // (E3.2)
      this.toAct = this.after(this.dealer);
      return;
    }
    // The rest of the table to the last taker (E7.2), then the count (E8).
    if (this.table.length) {
      const taker = this.lastTaker >= 0 ? this.lastTaker : this.dealer;
      this.piles[teamOf(this.seating, taker)].push(...this.table);
      this.table = [];
    }
    this.toAct = -1;
    this.result = count(this.piles, this.escobas);
  }
}

/** Hands to the target (E9): the next dealer is the one to the right of the last (E3.3). */
export class Match {
  readonly seating: Seating;
  readonly target: number;
  dealer: number;
  readonly score: number[];
  hand: Hand | null = null;
  hands = 0;
  winner = -1;

  constructor(seating: Seating, target: number, dealer: number) {
    this.seating = seating;
    this.target = target;
    this.dealer = dealer;
    this.score = new Array(seating.teams).fill(0);
  }

  get finished(): boolean {
    return this.winner >= 0;
  }

  deal(deck: readonly number[]): Hand {
    if (this.hand) this.dealer = (this.dealer + 1) % this.seating.players;
    this.hand = new Hand(this.seating, this.dealer, deck);
    this.hands++;
    return this.hand;
  }

  /** Adds a finished hand's count (E9.2); a tie at the top plays one more hand (E9.3). */
  close(): void {
    const result = this.hand?.result;
    if (!result) throw new Error("no finished hand");
    result.forEach((c, t) => (this.score[t] += c.total));
    if (Math.max(...this.score) >= this.target) this.winner = winner(this.score);
  }
}

/** A fresh 40-card deck in the backend's order, for shuffling. */
export const newDeck = () => Array.from({ length: DECK_SIZE }, (_, i) => i);
