/**
 * Truco pica-pica for the lab (`@juegos/lab`): the adapter the lab's workers import. A
 * duplicate unit is two games on the same cards with the seats swapped, so the luck of the
 * deal cancels. Every random stream is keyed by (seed, unit, game, role), so two candidates
 * run on the same seed meet exactly the same deals and the same opponent draws: their results
 * are paired.
 *
 * - `partido`: a partido to the target per game; +1 won, -1 lost (the unit: wins minus one).
 * - `start`: the same from a random score, the same for both games of a unit.
 * - `mano`: one deal played twice at a score drawn for it; the candidate's points minus the
 *   opponent's.
 */

import { Clock, type LabGame, type LabTable } from "@juegos/lab/game";
import { MAX_LEGAL } from "../sim/actions.ts";
import { DECK_SIZE } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng, mix } from "../sim/rng.ts";
import { build, type Bot } from "../bots/index.ts";
import "../bots/cfr.ts";
import "../bots/deepsearch.ts";
import "../bots/habits.ts";
import { Observation, observe } from "../bots/obs.ts";
import { nameOf } from "./catalog.ts";

export type Metric = "partido" | "start" | "mano";
const ME = 1;
const OPP = 2;
const DEAL = 3;
const START = 4;

export class Table implements LabTable<Bot> {
  private readonly obs = new Observation();
  private readonly rngs = [new Rng(0), new Rng(0)];
  private readonly dealRng = new Rng(0);
  private readonly deck = new Int8Array(DECK_SIZE);
  private readonly cards = new Int8Array(6);
  readonly legal = new Int8Array(MAX_LEGAL);

  private readonly duel = new Duel();
  private readonly target: number;
  private clock = new Clock();

  constructor(target: number) {
    this.target = target;
  }

  /** Game `game` of a unit: the candidate sits at seat `game`. */
  play(
    metric: string,
    seed: number,
    unit: number,
    game: number,
    me: Bot,
    opp: Bot,
    clock: Clock,
  ): number {
    const seats = game === 0 ? [me, opp] : [opp, me];
    const mySeat = game;
    this.clock = clock;
    this.rngs[mySeat].seed(mix(seed, unit, game, ME));
    this.rngs[1 - mySeat].seed(mix(seed, unit, game, OPP));
    if (metric === "mano") return this.mano(seed, unit, seats, mySeat);
    return this.partido(seed, unit, seats, mySeat, metric === "start") === mySeat ? 1 : -1;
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
      this.playMano(p.deal(this.dealRng), seats, mySeat);
      p.close();
    }
    return p.winner;
  }

  private mano(seed: number, unit: number, seats: Bot[], mySeat: number): number {
    const r = this.dealRng.seed(mix(seed, unit, DEAL));
    // From a sorted deck, so the deal depends on (seed, unit) only, not on earlier units.
    for (let i = 0; i < DECK_SIZE; i++) this.deck[i] = i;
    r.shuffle(this.deck);
    for (let i = 0; i < 6; i++) this.cards[i] = this.deck[i];
    // A score from the partido's range, the same for both games of the unit.
    const s0 = r.int(this.target - 2);
    const s1 = r.int(this.target - 2);
    const scores = mySeat === 0 ? [s0, s1] : [s1, s0];
    const duel = this.duel;
    duel.deal(this.cards, 0, scores[0], scores[1], this.target);
    this.playMano(duel, seats, mySeat);
    return duel.points[mySeat] - duel.points[1 - mySeat];
  }

  /** Plays a dealt mano out. */
  playMano(duel: Duel, seats: Bot[], mySeat: number): void {
    const clock = this.clock;
    while (!duel.finished) {
      const seat = duel.toAct;
      observe(duel, seat, this.obs);
      let action: number;
      if (seat === mySeat) {
        const t = performance.now();
        action = seats[seat].act(this.obs, this.rngs[seat]);
        clock.record(performance.now() - t);
      } else action = seats[seat].act(this.obs, this.rngs[seat]);
      if (!this.obs.isLegal(action)) {
        throw new Error(`${seats[seat].name} played an illegal move: ${action}`);
      }
      duel.apply(action);
    }
  }
}

export const truco: LabGame<Bot> = {
  id: "truco",
  module: import.meta.url,
  rotations: 2,
  metrics: {
    partido: { kind: "win", label: "partidos won" },
    start: { kind: "win", label: "partidos won from a random score" },
    mano: { kind: "points", label: "points per mano" },
  },
  build,
  name: nameOf,
  table: (target) => new Table(target),
};

export default truco;
