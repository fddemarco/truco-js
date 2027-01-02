/**
 * The mistakes of a weaker bot, one against one (`beginner.ts`) or with partners
 * (`teambeginner.ts`): what it believes of its own hand, and how it doubts between moves.
 */

import * as A from "../sim/actions.ts";
import { DECK_SIZE, RANK } from "../sim/cards.ts";
import type { Rng } from "../sim/rng.ts";
import type { Params } from "./bot.ts";

/** The farthest a card is misjudged: a 3 passes for a 7 de coin, never for a 4. */
export const REACH = 4;

/** The tallies there are, in order: none is between 7 and 20. */
const TALLIES = Array.from({ length: 34 }, (_, t) => t).filter((t) => t <= 7 || t >= 20);

/** What `params.forget` leaves out ("score+said"), checked against what can be. */
export function forgotten(params: Params, known: readonly string[]): string[] {
  const what = String(params.forget ?? "")
    .split("+")
    .filter(Boolean);
  const unknown = what.find((w) => !known.includes(w));
  if (unknown) throw new Error(`beginner: can't forget ${unknown}`);
  return what;
}

/** Takes one of a net's moves, from its policy `p`: the best one, or with `loose` one of those it
 * likes, by how much it likes each. */
export class Doubt {
  private readonly loose: number;
  private readonly floor: number;
  private weights = new Float64Array(0);

  constructor(params: Params) {
    this.loose = Number(params.loose ?? 0);
    this.floor = Number(params.floor ?? 0);
  }

  choose(best: number, p: Float32Array, mask: Uint8Array, rng?: Rng): number {
    if (!this.loose || !rng) return best;
    if (this.weights.length !== p.length) this.weights = new Float64Array(p.length);
    const { weights } = this;
    let sum = 0;
    for (let a = 0; a < p.length; a++) {
      const liked = mask[a] && p[a] >= this.floor * p[best];
      sum += weights[a] = liked ? (p[a] / p[best]) ** (1 / this.loose) : 0;
    }
    let u = rng.next() * sum;
    for (let a = 0; a < p.length; a++) if (weights[a] && (u -= weights[a]) <= 0) return a;
    return best;
  }
}

/** What a bot believes of its hand, drawn once a hand. */
export class Misjudgement {
  /** Whether it ever gets its hand wrong. */
  readonly any: boolean;
  private readonly misjudge: number;
  private readonly miscount: number;
  /** The cards it takes for others. */
  private readonly takenFor = new Map<number, number>();
  /** How many steps off its tally is. */
  private off = 0;

  constructor(params: Params) {
    this.misjudge = Number(params.misjudge ?? 0);
    this.miscount = Number(params.miscount ?? 0);
    this.any = this.misjudge > 0 || this.miscount > 0;
  }

  /** Looks at the cards it holds, and at any others of its team that it sees. */
  look(cards: Iterable<number>, rng: Rng): void {
    this.takenFor.clear();
    const hand = [...cards];
    const used = new Set(hand);
    for (const card of hand) {
      if (rng.next() >= this.misjudge) continue;
      const near: number[] = [];
      for (let c = 0; c < DECK_SIZE; c++) {
        const far = Math.abs(RANK[c] - RANK[card]);
        if (!used.has(c) && far > 0 && far <= REACH) near.push(c);
      }
      const other = near[rng.int(near.length)];
      used.add(other);
      this.takenFor.set(card, other);
    }
    this.off = this.miscount ? rng.int(2 * this.miscount + 1) - this.miscount : 0;
  }

  /** The card it thought it had is on the table: it looks at its own again. */
  seePlayed(card: number): void {
    for (const [mine, other] of this.takenFor) if (other === card) this.takenFor.delete(mine);
  }

  /** What it takes a card of its own for; any other action as it is. */
  believed(card: number): number {
    return this.takenFor.get(card) ?? card;
  }

  /** The action it makes, once it chose by what it believes. */
  real(action: number): number {
    if (action < A.ENVIDO)
      for (const [card, other] of this.takenFor) if (other === action) return card;
    return action;
  }

  tally(real: number): number {
    const step = TALLIES.indexOf(real) + this.off;
    return TALLIES[Math.max(0, Math.min(TALLIES.length - 1, step))];
  }
}
