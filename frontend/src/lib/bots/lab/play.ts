/**
 * The lab's units of play, each one duplicate: the same cards are played twice with the seats
 * swapped, so the luck of the deal cancels. Every random stream is keyed by (seed, unit, game,
 * role), so two candidates run on the same seed meet exactly the same deals and the same
 * opponent draws: their results are paired.
 *
 * - `partido`: two partidos to the target from the same deal sequence; the value is the
 *   candidate's wins minus one (-1, 0 or +1).
 * - `mano`: one deal played twice at a score drawn for it; the value is the candidate's points
 *   minus the opponent's, per mano.
 */

import { MAX_LEGAL } from "../sim/actions.ts";
import { DECK_SIZE } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng, mix } from "../sim/rng.ts";
import type { Bot } from "../bots/bot.ts";
import { Observation, observe } from "../bots/obs.ts";

/** partido: won from 0-0; start: won from a random score (the same for both games of a
 * unit); mano: points per mano at a random score. */
export type Metric = "partido" | "start" | "mano";
const ME = 1;
const OPP = 2;
const DEAL = 3;
const START = 4;

/** Times the candidate's decisions: total, count, and every 16th one for percentiles. */
export class Clock {
  total = 0;
  count = 0;
  readonly samples: number[] = [];
}

export class Table {
  private readonly obs = new Observation();
  private readonly rngs = [new Rng(0), new Rng(0)];
  private readonly dealRng = new Rng(0);
  private readonly deck = new Int8Array(DECK_SIZE);
  private readonly cards = new Int8Array(6);
  readonly legal = new Int8Array(MAX_LEGAL);

  private readonly duel = new Duel();
  private readonly target: number;
  readonly clock: Clock;

  constructor(target: number, clock = new Clock()) {
    this.target = target;
    this.clock = clock;
    for (let i = 0; i < DECK_SIZE; i++) this.deck[i] = i;
  }

  /** The candidate's value for one duplicate unit against `opp`. */
  unit(metric: Metric, seed: number, unit: number, me: Bot, opp: Bot): number {
    let value = 0;
    for (let game = 0; game < 2; game++) {
      const seats = game === 0 ? [me, opp] : [opp, me];
      const mySeat = game;
      this.rngs[mySeat].seed(mix(seed, unit, game, ME));
      this.rngs[1 - mySeat].seed(mix(seed, unit, game, OPP));
      value +=
        metric !== "mano"
          ? this.partido(seed, unit, seats, mySeat, metric === "start") === mySeat
            ? 0.5
            : -0.5
          : this.mano(seed, unit, seats, mySeat);
    }
    return metric !== "mano" ? value : value / 2;
  }

  private partido(
    seed: number,
    unit: number,
    seats: Bot[],
    mySeat: number,
    randomStart = false,
  ): number {
    const p = new Partido(this.target, 0);
    if (randomStart) {
      const r = this.dealRng.seed(mix(seed, unit, START));
      const mine = r.int(this.target);
      const theirs = r.int(this.target);
      p.score[mySeat] = mine;
      p.score[1 - mySeat] = theirs;
    }
    for (const b of seats) b.reset?.();
    for (let k = 0; !p.finished; k++) {
      this.dealRng.seed(mix(seed, unit, k, DEAL));
      this.play(p.deal(this.dealRng), seats, mySeat);
      p.close();
    }
    return p.winner;
  }

  private mano(seed: number, unit: number, seats: Bot[], mySeat: number): number {
    const r = this.dealRng.seed(mix(seed, unit, DEAL));
    r.shuffle(this.deck);
    for (let i = 0; i < 6; i++) this.cards[i] = this.deck[i];
    // A score from the partido's range, the same for both games of the unit.
    const s0 = r.int(this.target - 2);
    const s1 = r.int(this.target - 2);
    const scores = mySeat === 0 ? [s0, s1] : [s1, s0];
    const duel = this.duel;
    duel.deal(this.cards, 0, scores[0], scores[1], this.target);
    this.play(duel, seats, mySeat);
    return duel.points[mySeat] - duel.points[1 - mySeat];
  }

  /** Plays a dealt mano out. */
  play(duel: Duel, seats: Bot[], mySeat: number): void {
    const clock = this.clock;
    while (!duel.finished) {
      const seat = duel.toAct;
      observe(duel, seat, this.obs);
      let action: number;
      if (seat === mySeat) {
        const t = performance.now();
        action = seats[seat].act(this.obs, this.rngs[seat]);
        const dt = performance.now() - t;
        clock.total += dt;
        if ((clock.count++ & 15) === 0) clock.samples.push(dt);
      } else action = seats[seat].act(this.obs, this.rngs[seat]);
      if (!this.obs.isLegal(action)) {
        throw new Error(`${seats[seat].name} played an illegal move: ${action}`);
      }
      duel.apply(action);
    }
  }
}
