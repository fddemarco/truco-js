/**
 * A toy game for the lab's own tests: two players get two cards from 0-9 each; a player may
 * swap its lower card for the next card of the deck. The higher sum wins (+1, -1, 0 on a
 * tie); `points` scores the difference. Bots: `stand` never swaps, `swap` swaps below
 * `params.below`, `crash` throws.
 */

import { Clock, type LabGame, type LabTable, type Spec } from "../game.ts";
import { Rng, mix } from "../rng.ts";

type Agent = { name: string; swap(low: number, rng: Rng): boolean };

const DEAL = 1;
const SEAT = 2;

function build(spec: Spec): Agent {
  const name = spec.name ?? spec.family;
  if (spec.family === "stand") return { name, swap: () => false };
  if (spec.family === "swap") {
    const below = Number(spec.params?.below ?? 5);
    return { name, swap: (low, rng) => low < below || rng.next() < 0.05 };
  }
  throw new Error(`unknown bot family: ${spec.family}`);
}

class Table implements LabTable<Agent> {
  private readonly deal = new Rng(0);
  private readonly rngs = [new Rng(0), new Rng(0)];

  play(
    metric: string,
    seed: number,
    unit: number,
    rotation: number,
    me: Agent,
    opp: Agent,
    clock: Clock,
  ): number {
    const seats = rotation === 0 ? [me, opp] : [opp, me];
    const r = this.deal.seed(mix(seed, unit, DEAL));
    const cards = Array.from({ length: 6 }, () => r.int(10));
    const sums = [0, 1].map((s) => {
      const hand = [cards[2 * s], cards[2 * s + 1]];
      const rng = this.rngs[s].seed(mix(seed, unit, rotation, SEAT, s === rotation ? 0 : 1));
      const t = performance.now();
      const swap = seats[s].swap(Math.min(...hand), rng);
      if (s === rotation) clock.record(performance.now() - t);
      return swap ? Math.max(...hand) + cards[4 + s] : hand[0] + hand[1];
    });
    const diff = sums[rotation] - sums[1 - rotation];
    return metric === "points" ? diff : Math.sign(diff);
  }
}

export const highcard: LabGame<Agent> = {
  id: "highcard",
  module: import.meta.url,
  rotations: 2,
  metrics: {
    win: { kind: "win", label: "games won" },
    points: { kind: "points", label: "points per game" },
  },
  build,
  name: (spec) => spec.name ?? spec.family,
  table: () => new Table(),
};

export default highcard;
