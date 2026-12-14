/**
 * A one against one partido (pica-pica format) in strict mode: manos dealt until a team
 * reaches the target (1.3-1.5, 5.5-5.7), as `backend/app/truco/match.py` plays it.
 */

import { DECK_SIZE } from "./cards.ts";
import { Duel, NOBODY } from "./duel.ts";
import type { Rng } from "./rng.ts";

export class Partido {
  readonly score = new Int16Array(2);
  readonly duel = new Duel();
  dealer = 0;
  manos = 0;
  winner = NOBODY;
  private readonly deck = new Int8Array(DECK_SIZE);
  private readonly cards = new Int8Array(6);

  readonly target: number;

  constructor(target = 30, dealer = 0) {
    this.target = target;
    this.dealer = dealer;
    for (let i = 0; i < DECK_SIZE; i++) this.deck[i] = i;
  }

  get finished(): boolean {
    return this.winner !== NOBODY;
  }

  /** The mano of the next deal: the dealer's right (2, 5.5). */
  get mano(): number {
    return 1 - this.dealer;
  }

  /** Deals the next mano from a shuffle by `rng`, or the given cards (seat 0's three, then
   * seat 1's), one at a time from the mano (5.5). */
  deal(rng: Rng | null, cards?: ArrayLike<number>): Duel {
    let hand: ArrayLike<number>;
    if (cards) hand = cards;
    else {
      rng!.shuffle(this.deck);
      const mano = this.mano;
      for (let i = 0; i < 3; i++) {
        this.cards[mano * 3 + i] = this.deck[i * 2];
        this.cards[(1 - mano) * 3 + i] = this.deck[i * 2 + 1];
      }
      hand = this.cards;
    }
    return this.duel.deal(hand, this.mano, this.score[0], this.score[1], this.target);
  }

  /** Scores the finished mano: capped at the target (1.5); the deal passes right (5.7). */
  close(): void {
    const d = this.duel;
    for (let t = 0; t < 2; t++) {
      this.score[t] = Math.min(this.target, this.score[t] + d.points[t]);
    }
    this.manos++;
    this.dealer = 1 - this.dealer;
    for (let t = 0; t < 2; t++) if (this.score[t] >= this.target) this.winner = t;
  }
}
