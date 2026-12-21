/**
 * Chinchón's adapter for the bot lab (`@juegos/lab`): mano a mano (two seats, the 50-card
 * deck, menos diez, no reenganche), the candidate in each seat once per duplicate unit on the
 * same deals. The target is the limit (100 or 101). Metrics: `partida` (until one is left:
 * +1 a win, -1 a loss) and `mano` (one hand: the rival's points minus the candidate's, since
 * points are bad in chinchón).
 *
 * Deals are keyed by (seed, unit, hand), the first dealer by (seed, unit), the rebuilt mazo by
 * (seed, unit, rotation, hand) and each bot's random stream by (seed, unit, rotation, role), so
 * candidates on one seed are paired. Plain Node TypeScript: the lab's workers import this
 * module by its URL.
 */

import { Clock, type LabGame, type LabTable, type Spec } from "@juegos/lab/game";
import { Rng, mix } from "@juegos/lab/rng";
import { build, observe, type Bot } from "../bots/bots.ts";
import { Partida, newDeck, type Config } from "../sim/game.ts";

const DEAL = 1;
const DEALER = 2;
const BOT = 3;
const REBUILD = 4;
const MAX_HANDS = 80; // a partida to 100 takes about ten hands
// Two bots that only ever take the pozo would swap cards forever: such a unit is a draw.
const MAX_MOVES = 2000;

class Table implements LabTable<Bot> {
  private readonly deal = new Rng(0);
  private readonly rebuild = new Rng(0);
  private readonly rngs = [new Rng(0), new Rng(0)];
  private readonly config: Config;

  constructor(limit: number) {
    this.config = { players: 2, deck: 50, limit, menosDiez: true, reenganche: false };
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
    const partida = new Partida(this.config, mix(seed, unit, DEALER) & 1);
    const hands = metric === "mano" ? 1 : MAX_HANDS;
    for (let h = 0; h < hands && !partida.finished; h++) {
      const deck = newDeck(this.config);
      this.deal.seed(mix(seed, unit, DEAL, h)).shuffle(deck);
      this.rebuild.seed(mix(seed, unit, rotation, REBUILD, h));
      const hand = partida.deal(deck, (cards) => this.rebuild.shuffle(cards));
      for (let moves = 0; !hand.finished; moves++) {
        if (moves >= MAX_MOVES) return 0;
        const seat = hand.toAct;
        const obs = observe(hand, seat, partida.scores);
        const t = seat === rotation ? performance.now() : 0;
        const i = seats[seat].decide(obs, rngs[seat]);
        if (seat === rotation) clock.record(performance.now() - t);
        const move = obs.legal[i];
        if (!move) throw new Error(`${seats[seat].name} chose move ${i} of ${obs.legal.length}`);
        hand.play(seat, move);
      }
      partida.close();
    }
    const s = partida.scores;
    if (metric === "mano") return s[1 - rotation] - s[rotation];
    if (!partida.finished) return 0;
    return partida.winner === rotation ? 1 : -1;
  }
}

export const chinchon: LabGame<Bot> = {
  id: "chinchon",
  module: import.meta.url,
  rotations: 2,
  metrics: {
    partida: { kind: "win", label: "partidas won" },
    mano: { kind: "points", label: "points per hand under the rival" },
  },
  build: (spec: Spec) => build(spec),
  name: (spec: Spec) => spec.name ?? spec.family,
  table: (limit: number) => new Table(limit === 101 ? 101 : 100),
};

export default chinchon;
