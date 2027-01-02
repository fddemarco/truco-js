/**
 * Conga: what a hand and a match change of chinchón's (`lib/chinchon/sim/game.ts`).
 *
 * Rules cited as (K6.1) are in docs/rulebook-conga.md.
 */
import { DISCARD, Hand, Match, type Move, type Shuffle } from "../../chinchon/sim/game.ts";
import { isJoker, type Arrangement } from "../../chinchon/sim/melds.ts";

/** Why a hand that could otherwise cut may not. */
export type NoCut = "first_round" | "jokers" | "limit";

export class CongaHand extends Hand {
  /** Each seat's before the hand. */
  readonly scores: number[];
  /** How many cards were thrown. */
  throws = 0;

  constructor(match: CongaMatch, seats: number[], shuffled: readonly number[]) {
    super(match.config, seats, match.dealer, shuffled);
    this.scores = [...match.scores];
  }

  /** The opener gets an eighth card and starts the pile with one (K3.2). */
  protected open(): void {
    this.hands[this.toAct].push(this.stock.pop()!);
    this.phase = DISCARD;
  }

  /** The opener has yet to throw their eighth card (K3.2). */
  get opening(): boolean {
    return this.phase === DISCARD && !this.throws;
  }

  play(seat: number, move: Move, shuffle: Shuffle): void {
    super.play(seat, move, shuffle);
    if (move.kind === "discard") this.throws++;
  }

  cutWith(seat: number, card: number): Arrangement | null {
    const laid = super.cutWith(seat, card);
    return laid && !this.refusal(seat, laid) ? laid : null;
  }

  /** Why `seat`, with few enough points to cut, may not cut now; null if it may, or if its cards
   * don't allow it anyway. */
  noCut(seat: number): NoCut | null {
    let found: NoCut | null = null;
    for (const card of this.hands[seat]) {
      const laid = super.cutWith(seat, card);
      if (!laid) continue;
      found = this.refusal(seat, laid);
      if (!found) return null;
    }
    return found;
  }

  private refusal(seat: number, laid: Arrangement): NoCut | null {
    if (this.throws < this.seats.length) return "first_round"; // (K6.2)
    if (this.hands[seat].filter(isJoker).length > 1) return "jokers"; // (K6.3)
    if (this.scores[seat] + laid.points > this.config.limit) return "limit"; // (K6.4)
    return null;
  }

  /** Not when the cutter laid every card down (K6.6). */
  protected get laysOff(): boolean {
    return this.cutter < 0 || this.laid[this.cutter]!.loose.length > 0;
  }
}

export class CongaMatch extends Match {
  protected newHand(seats: number[], shuffled: readonly number[]): CongaHand {
    return new CongaHand(this, seats, shuffled);
  }
}
