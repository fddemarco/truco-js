/**
 * `trap`: any bot (`base`, a BotSpec as JSON) plus the habits that beat the champion by hand
 * (`lab/human.ts`, games notebook/human/g1 and g2; note 0066). Everywhere else the base plays.
 *
 * - Raise the last ronda (`raise`, on): answering a truco with one card left, rank `strong` or
 *   better (a 2 and up by default), before the rival's last card is played: raise (retruco,
 *   vale cuatro) or, with no raise left, quiero. The champion sings the truco for the last
 *   ronda on air and calls the raise with a 3 or a 10. +2.2% head to head, +0.1% over the pool.
 * - Slow play (`slow`, off): after winning the first ronda with a strong card and a weaker one,
 *   lead the weaker one without a truco, to draw that truco. It added nothing (note 0066).
 */

import * as A from "../sim/actions.ts";
import { cardId, RANK } from "../sim/cards.ts";
import { ANSWERING, NOBODY, PLAYING } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";

export class TrapBot implements Bot {
  readonly name: string;
  private readonly base: Bot;
  private readonly strong: number;
  private readonly slow: boolean;
  private readonly raise: boolean;
  private readonly cards = new Int8Array(3);

  constructor(params: Params) {
    const spec = JSON.parse(String(params.base ?? '{"family":"smart"}')) as BotSpec;
    this.base = build(spec);
    this.strong = Number(params.strong ?? RANK[cardId(2, "espada")]);
    this.slow = Number(params.slow ?? 0) === 1;
    this.raise = Number(params.raise ?? 1) === 1;
    this.name = `trap(${spec.name ?? spec.family})`;
  }

  reset(): void {
    this.base.reset?.();
  }

  act(obs: Observation, rng: Rng): number {
    // The base always sees the move, so a stateful base keeps its memory.
    const a = this.base.act(obs, rng);
    const d = obs.d;
    const me = obs.seat;
    const n = obs.myCards(this.cards);
    let best = -1;
    let low = -1;
    for (let i = 0; i < n; i++) {
      const c = this.cards[i];
      if (best < 0 || RANK[c] > RANK[best]) best = c;
      if (low < 0 || RANK[c] < RANK[low]) low = c;
    }
    if (best < 0 || RANK[best] < this.strong) return a;
    if (
      this.slow &&
      d.phase === PLAYING &&
      n === 2 &&
      d.rondas === 1 &&
      d.inRonda === 0 &&
      d.results[0] === me &&
      d.trucoLevel === 0 &&
      RANK[low] < RANK[best]
    ) {
      return low;
    }
    if (
      this.raise &&
      d.phase === ANSWERING &&
      d.envidoPending === NOBODY &&
      n === 1 &&
      d.rondas === 2 &&
      d.inRonda === 0
    ) {
      for (const raise of [A.RETRUCO, A.VALE_CUATRO]) if (obs.isLegal(raise)) return raise;
      return A.QUIERO;
    }
    return a;
  }
}

register("trap", (params) => new TrapBot(params));
