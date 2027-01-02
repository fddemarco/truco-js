/**
 * Escoba's adapter for the bot lab (`@games/lab`): heads up, the candidate in each seat
 * once per duplicate unit on the same deals. Metrics: `match` (to the target, +1 a win,
 * -1 a loss) and `hand` (one hand: the candidate's points minus the rival's).
 *
 * Deals are keyed by (seed, unit, hand), the first dealer by (seed, unit), and each bot's
 * random stream by (seed, unit, rotation, role), so candidates on one seed are paired.
 * Plain Node TypeScript: the lab's workers import this module by its URL.
 */

import { Clock, type LabGame, type LabTable, type Spec } from "@games/lab/game";
import { Rng, mix } from "@games/lab/rng";
import { build, observe, type Bot } from "../bots/bots.ts";
import { Match, newDeck } from "../sim/game.ts";

const DEAL = 1;
const DEALER = 2;
const BOT = 3;
const SEATING = { players: 2, teams: 2 };
const MAX_HANDS = 60; // a match to 30 takes a dozen hands; ties at the top add one each

class Table implements LabTable<Bot> {
  private readonly deal = new Rng(0);
  private readonly rngs = [new Rng(0), new Rng(0)];
  private readonly target: number;

  constructor(target: number) {
    this.target = target;
  }

  play(
    metric: string,
    seed: number,
    unit: number,
    rotation: number,
    me: Bot,
    opp: Bot,
    clock: Clock,
  ): number {
    const seats = rotation === 0 ? [me, opp] : [opp, me];
    const rngs = [0, 1].map((s) =>
      this.rngs[s].seed(mix(seed, unit, rotation, BOT, s === rotation ? 0 : 1)),
    );
    const dealer = mix(seed, unit, DEALER) & 1;
    const match = new Match(SEATING, this.target, dealer);
    const hands = metric === "hand" ? 1 : MAX_HANDS;
    for (let h = 0; h < hands && !match.finished; h++) {
      const deck = newDeck();
      this.deal.seed(mix(seed, unit, DEAL, h)).shuffle(deck);
      const hand = match.deal(deck);
      while (!hand.finished) {
        const seat = hand.toAct;
        const obs = observe(hand, seat, match.score, this.target);
        const t = seat === rotation ? performance.now() : 0;
        const i = seats[seat].decide(obs, rngs[seat]);
        if (seat === rotation) clock.record(performance.now() - t);
        const move = obs.legal[i];
        if (!move) throw new Error(`${seats[seat].name} chose move ${i} of ${obs.legal.length}`);
        hand.play(seat, move);
      }
      match.close();
    }
    if (metric === "hand") return match.score[rotation] - match.score[1 - rotation];
    if (!match.finished) return 0;
    return match.winner === rotation ? 1 : -1;
  }
}

export const escoba: LabGame<Bot> = {
  id: "escoba",
  module: import.meta.url,
  rotations: 2,
  metrics: {
    match: { kind: "win", label: "matches won" },
    hand: { kind: "points", label: "points per hand over the rival" },
  },
  build: (spec: Spec) => build(spec),
  name: (spec: Spec) => spec.name ?? spec.family,
  table: (target: number) => new Table(target),
};

export default escoba;
