/**
 * The `beginner` family: any bot (`base`, a BotSpec as JSON) with a beginner's mistakes, for the
 * levels under it. It never makes a move at random: it plays its best, as it sees the table
 * (docs/adr/2026-12-28-weaker-bots-forget-and-misjudge.md).
 *
 * - `forget`: what it doesn't take into account, joined by "+": "rival" (how the rival played in
 *   the earlier manos), "score", "played" (the cards of the rondas already closed) and "said"
 *   (what was sung in this mano). Only for a `deep` base: the others don't read their inputs apart.
 * - `loose`: how evenly it chooses among the moves it likes, 0 always the best one, and never one
 *   that it likes less than `floor` times its favourite. Only for a `deep` base too.
 * - `misjudge`: the chance that it takes one of its cards for another, up to `REACH` places away
 *   in truco's order.
 * - `miscount`: how many steps off its count of the envido can be.
 *
 * What it believes of its hand is drawn once and lasts the mano, so its moves fit together.
 */

import * as A from "../sim/actions.ts";
import { DECK_SIZE, RANK } from "../sim/cards.ts";
import type { Duel } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import {
  actionOf,
  DeepBot,
  DeepNet,
  forget,
  FORGETS,
  MOVES,
  shapeOf,
  type Forgets,
} from "./deep.ts";
import { Observation } from "./obs.ts";

/** The farthest a card is misjudged: a 3 passes for a 7 de oro, never for a 4. */
export const REACH = 4;

/** Which mano this is: the score changes every one. */
const manoOf = (d: Duel) => (d.scores[0] * 64 + d.scores[1]) * 2 + d.mano;

/** A net that leaves out some of what it reads and doesn't always choose its favourite. */
class ForgetfulBot extends DeepBot {
  private readonly forgets: Forgets[];
  private readonly forgetsRival: boolean;
  private readonly loose: number;
  private readonly floor: number;
  private readonly weights = new Float64Array(MOVES);
  private mano = -1;

  constructor(net: DeepNet, params: Params) {
    super(net);
    const what = String(params.forget ?? "")
      .split("+")
      .filter(Boolean);
    this.forgets = FORGETS.filter((f) => what.includes(f));
    this.forgetsRival = what.includes("rival");
    const known: string[] = [...FORGETS, "rival"];
    const unknown = what.find((w) => !known.includes(w));
    if (unknown) throw new Error(`beginner: can't forget ${unknown}`);
    this.loose = Number(params.loose ?? 0);
    this.floor = Number(params.floor ?? 0);
  }

  override reset(): void {
    super.reset();
    this.mano = -1;
  }

  override think(obs: Observation): number {
    const mano = manoOf(obs.d);
    if (this.forgetsRival && mano !== this.mano) this.recall.reset();
    this.mano = mano;
    const moves = super.think(obs);
    if (this.forgets.length) {
      forget(this.x, obs.d, this.forgets);
      this.net.forward(this.x, this.recall.context, this.mask, this.p);
    }
    return moves;
  }

  override act(obs: Observation, rng?: Rng): number {
    this.think(obs);
    const best = this.best();
    return actionOf(obs, this.loose && rng ? this.choose(best, rng) : best, this.slots);
  }

  /** One of the moves it likes, by how much it likes each. */
  private choose(best: number, rng: Rng): number {
    const { p, mask, weights } = this;
    let sum = 0;
    for (let a = 0; a < MOVES; a++) {
      const liked = mask[a] && p[a] >= this.floor * p[best];
      sum += weights[a] = liked ? (p[a] / p[best]) ** (1 / this.loose) : 0;
    }
    let u = rng.next() * sum;
    for (let a = 0; a < MOVES; a++) if (weights[a] && (u -= weights[a]) <= 0) return a;
    return best;
  }
}

/** The tantos there are, in order: none is between 7 and 20. */
const TANTOS = Array.from({ length: 34 }, (_, t) => t).filter((t) => t <= 7 || t >= 20);

/** The mano as the bot believes it is. */
class Belief extends Observation {
  tanto = 0;
  override myTanto(): number {
    return this.tanto;
  }
}

export class BeginnerBot implements Bot {
  readonly name = "beginner";
  private readonly base: Bot;
  private readonly misjudge: number;
  private readonly miscount: number;
  private readonly belief = new Belief();
  private mano = -1;
  /** The cards it takes for others. */
  private readonly takenFor = new Map<number, number>();
  /** How many steps off its tanto is. */
  private off = 0;

  constructor(params: Params) {
    const spec = JSON.parse(String(params.base ?? '{"family":"random"}')) as BotSpec;
    const { base: _, ...own } = params;
    if (own.forget || own.loose) {
      if (spec.family !== "deep") throw new Error(`beginner: ${spec.family} can't forget`);
      const net = DeepNet.parse(shapeOf(spec.params ?? {}), String(spec.params?.weights));
      this.base = new ForgetfulBot(net, own);
    } else this.base = build(spec);
    this.misjudge = Number(params.misjudge ?? 0);
    this.miscount = Number(params.miscount ?? 0);
  }

  reset(): void {
    this.base.reset?.();
    this.mano = -1;
  }

  /** Draws what it will believe of its hand. */
  private look(d: Duel, seat: number, rng: Rng): void {
    this.takenFor.clear();
    const mine = d.dealt.slice(seat * 3, seat * 3 + 3);
    const used = new Set(mine);
    for (const card of mine) {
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

  act(obs: Observation, rng: Rng): number {
    if (!this.misjudge && !this.miscount) return this.base.act(obs, rng);
    const d = obs.d;
    const { belief, takenFor } = this;
    const mano = manoOf(d);
    if (mano !== this.mano) this.look(d, obs.seat, rng);
    this.mano = mano;
    // The card it thought it had is on the table: it looks at its own again.
    for (let i = 0; i < d.rondas * 2 + d.inRonda; i++)
      for (const [card, other] of takenFor) if (other === d.played[i]) takenFor.delete(card);
    belief.d.copyFrom(d);
    belief.seat = obs.seat;
    belief.nLegal = obs.nLegal;
    for (let i = obs.seat * 3; i < obs.seat * 3 + 3; i++)
      belief.d.hand[i] = takenFor.get(d.hand[i]) ?? d.hand[i];
    for (let i = 0; i < obs.nLegal; i++)
      belief.legal[i] = takenFor.get(obs.legal[i]) ?? obs.legal[i];
    const step = TANTOS.indexOf(obs.myTanto()) + this.off;
    belief.tanto = TANTOS[Math.max(0, Math.min(TANTOS.length - 1, step))];
    const action = this.base.act(belief, rng);
    if (action < A.ENVIDO) for (const [card, other] of takenFor) if (other === action) return card;
    return action;
  }
}

register("beginner", (params) => new BeginnerBot(params));
