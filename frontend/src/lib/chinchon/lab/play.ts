/**
 * Chinchón's adapter for the bot lab (`@games/lab`): heads up (two seats, the 50-card
 * deck, minus ten, no rejoin), the candidate in each seat once per duplicate unit on the
 * same deals. The target is the limit (100 or 101). Metrics: `match` (until one is left:
 * +1 a win, -1 a loss) and `hand` (one hand: the rival's points minus the candidate's, since
 * points are bad in chinchón).
 *
 * Deals are keyed by (seed, unit, hand), the first dealer by (seed, unit), the rebuilt stock by
 * (seed, unit, rotation, hand) and each bot's random stream by (seed, unit, rotation, role), so
 * candidates on one seed are paired. Plain Node TypeScript: the lab's workers import this
 * module by its URL.
 */

import { Clock, type LabGame, type LabTable, type Spec } from "@games/lab/game";
import { Rng, mix } from "@games/lab/rng";
import { build, observe, type Bot } from "../bots/bots.ts";
import { Match, newDeck, type Config } from "../sim/game.ts";

const DEAL = 1;
const DEALER = 2;
const BOT = 3;
const REBUILD = 4;
const MAX_HANDS = 80; // a match to 100 takes about ten hands
// Two bots that only ever take the pile would swap cards forever: such a unit is a draw.
const MAX_MOVES = 2000;

class Table implements LabTable<Bot> {
  private readonly deal = new Rng(0);
  private readonly rebuild = new Rng(0);
  private readonly rngs = [new Rng(0), new Rng(0)];
  private readonly config: Config;

  constructor(limit: number) {
    this.config = { players: 2, deck: 50, limit, minusTen: true, rejoin: false };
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
    const match = new Match(this.config, mix(seed, unit, DEALER) & 1);
    const hands = metric === "hand" ? 1 : MAX_HANDS;
    for (let h = 0; h < hands && !match.finished; h++) {
      const deck = newDeck(this.config);
      this.deal.seed(mix(seed, unit, DEAL, h)).shuffle(deck);
      this.rebuild.seed(mix(seed, unit, rotation, REBUILD, h));
      const rebuild = (cards: number[]) => this.rebuild.shuffle(cards);
      const hand = match.deal(deck);
      for (let moves = 0; !hand.finished; moves++) {
        if (moves >= MAX_MOVES) return 0;
        const seat = hand.toAct;
        const obs = observe(hand, seat, match.scores);
        const t = seat === rotation ? performance.now() : 0;
        const i = seats[seat].decide(obs, rngs[seat]);
        if (seat === rotation) clock.record(performance.now() - t);
        const move = obs.legal[i];
        if (!move) throw new Error(`${seats[seat].name} chose move ${i} of ${obs.legal.length}`);
        hand.play(seat, move, rebuild);
      }
      match.close();
    }
    const s = match.scores;
    if (metric === "hand") return s[1 - rotation] - s[rotation];
    if (!match.finished) return 0;
    return match.winner === rotation ? 1 : -1;
  }
}

export const chinchon: LabGame<Bot> = {
  id: "chinchon",
  module: import.meta.url,
  rotations: 2,
  metrics: {
    match: { kind: "win", label: "matches won" },
    hand: { kind: "points", label: "points per hand under the rival" },
  },
  build: (spec: Spec) => build(spec),
  name: (spec: Spec) => spec.name ?? spec.family,
  table: (limit: number) => new Table(limit === 101 ? 101 : 100),
};

export default chinchon;
