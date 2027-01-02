/**
 * Which situation a decision is in, as one number, and how often each was trained on: the
 * trainer starts hands where it has been least (`Trainer`'s `scramble`).
 */

import type { Observation } from "../bots/obs.ts";
import { macroOf } from "../bots/rl.ts";
import { ENVIDO } from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { type Duel } from "../sim/duel.ts";

/** A card's truco rank as low (0), medium (1) or high (2). */
const third = (rank: number) => (rank <= 5 ? 0 : rank <= 9 ? 1 : 2);

/**
 * A hash of what matters in seat `me`'s situation, seen from that seat only: hand or pie, each
 * round's result, everything sung and by whom, its remaining cards as low, medium and high, its
 * tally (low, medium, high) until the envido is over, and the rival's card on the table. Left
 * out because they change nothing or little: suits (they only count through the tally), the
 * order cards were played in, and which seat is which. The score is left out as it is drawn
 * evenly, and earlier hands because they reach the bot as totals (`Memory`), whose order is lost.
 */
export function situationKey(d: Duel, me: number, tally: number): number {
  const rival = 1 - me;
  let h = 2166136261;
  const mix = (v: number) => {
    h = Math.imul(h ^ v, 16777619);
  };
  mix(d.opener === me ? 1 : 2);
  for (let i = 0; i < d.rounds; i++) {
    const won = d.results[i];
    mix(won === me ? 3 : won === rival ? 4 : 5);
  }
  mix(6);
  for (let i = 0; i < d.logLen; i++) {
    const a = d.log[i] & 63;
    if (a >= ENVIDO) mix(a * 2 + (d.log[i] >> 6 === me ? 1 : 0));
  }
  const held = [0, 0, 0];
  for (let i = me * 3; i < me * 3 + 3; i++) if (d.hand[i] >= 0) held[third(RANK[d.hand[i]])]++;
  mix(200 + held[0] * 16 + held[1] * 4 + held[2]);
  mix(d.envidoDone ? 300 : tally < 20 ? 301 : tally < 27 ? 302 : 303);
  const lead = d.rounds * 2;
  mix(d.inRound === 1 && d.playedBy[lead] === rival ? 310 + third(RANK[d.played[lead]]) : 309);
  return h >>> 0;
}

/** The situation, the moves it allows and whether either side is near the end: what a bot's
 * losses are added up by (`leaks.ts`). */
export function leakKey(d: Duel, me: number, obs: Observation): string {
  let moves = 0;
  for (let i = 0; i < obs.nLegal; i++) moves |= 1 << macroOf(obs.legal[i]);
  const near = (seat: number) => (d.scores[seat] >= d.target - 6 ? 1 : 0);
  return `${situationKey(d, me, obs.myTally())}/${moves}/${near(me)}${near(1 - me)}`;
}

/** How many decisions were trained on in each situation. */
export class Visits {
  private readonly counts = new Map<number, number>();
  total = 0;

  add(key: number): void {
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
    this.total++;
  }

  get distinct(): number {
    return this.counts.size;
  }

  /** The chance of starting to train here: 1 where it has been no more than the average
   * situation, falling as 1 / sqrt(visits) beyond it, as count-based exploration does. */
  startChance(key: number): number {
    const n = this.counts.get(key) ?? 0;
    return n ? Math.min(1, Math.sqrt(this.total / this.counts.size / n)) : 1;
  }

  /** How many situations hold `share` of the decisions: few means repetitive training. */
  holding(share: number): number {
    const sorted = [...this.counts.values()].sort((a, b) => b - a);
    let sum = 0;
    let k = 0;
    while (k < sorted.length && sum < share * this.total) sum += sorted[k++];
    return k;
  }
}
