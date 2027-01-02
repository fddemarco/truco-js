/**
 * The `beginner` family: any bot (`base`, a BotSpec as JSON) with a beginner's mistakes, for the
 * levels under it. It never makes a move at random: it plays its best, as it sees the table
 * (docs/adr/2026-12-28-weaker-bots-forget-and-misjudge.md).
 *
 * - `forget`: what it doesn't take into account, joined by "+": "rival" (how the rival played in
 *   the earlier hands), "score", "played" (the cards of the rounds already closed) and "said"
 *   (what was sung in this hand). Only for a `deep` base: the others don't read their inputs apart.
 * - `loose`: how evenly it chooses among the moves it likes, 0 always the best one, and never one
 *   that it likes less than `floor` times its favourite. Only for a `deep` base too.
 * - `misjudge`: the chance that it takes one of its cards for another, up to `REACH` places away
 *   in truco's order.
 * - `miscount`: how many steps off its count of the envido can be.
 *
 * What it believes of its hand is drawn once and lasts the hand, so its moves fit together.
 */

import type { Duel } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import { actionOf, DeepBot, DeepNet, forget, FORGETS, shapeOf, type Forgets } from "./deep.ts";
import { Doubt, forgotten, Misjudgement } from "./mistakes.ts";
import { Observation } from "./obs.ts";

/** Which hand this is: the score changes every one. */
const handIdOf = (d: Duel) => (d.scores[0] * 64 + d.scores[1]) * 2 + d.opener;

/** A net that leaves out some of what it reads and doesn't always choose its favourite. */
class ForgetfulBot extends DeepBot {
  private readonly forgets: Forgets[];
  private readonly forgetsRival: boolean;
  private readonly doubt: Doubt;
  private handId = -1;

  constructor(net: DeepNet, params: Params) {
    super(net);
    const what = forgotten(params, [...FORGETS, "rival"]);
    this.forgets = FORGETS.filter((f) => what.includes(f));
    this.forgetsRival = what.includes("rival");
    this.doubt = new Doubt(params);
  }

  override reset(): void {
    super.reset();
    this.handId = -1;
  }

  override think(obs: Observation): number {
    const handId = handIdOf(obs.d);
    if (this.forgetsRival && handId !== this.handId) this.recall.reset();
    this.handId = handId;
    const moves = super.think(obs);
    if (this.forgets.length) {
      forget(this.x, obs.d, this.forgets);
      this.net.forward(this.x, this.recall.context, this.mask, this.p);
    }
    return moves;
  }

  override act(obs: Observation, rng?: Rng): number {
    this.think(obs);
    return actionOf(obs, this.doubt.choose(this.best(), this.p, this.mask, rng), this.slots);
  }
}

/** The hand as the bot believes it is. */
class Belief extends Observation {
  tally = 0;
  override myTally(): number {
    return this.tally;
  }
}

export class BeginnerBot implements Bot {
  readonly name = "beginner";
  private readonly base: Bot;
  private readonly hand: Misjudgement;
  private readonly belief = new Belief();
  private handId = -1;

  constructor(params: Params) {
    const spec = JSON.parse(String(params.base ?? '{"family":"random"}')) as BotSpec;
    const { base: _, ...own } = params;
    if (own.forget || own.loose) {
      if (spec.family !== "deep") throw new Error(`beginner: ${spec.family} can't forget`);
      const net = DeepNet.parse(shapeOf(spec.params ?? {}), String(spec.params?.weights));
      this.base = new ForgetfulBot(net, own);
    } else this.base = build(spec);
    this.hand = new Misjudgement(params);
  }

  reset(): void {
    this.base.reset?.();
    this.handId = -1;
  }

  act(obs: Observation, rng: Rng): number {
    if (!this.hand.any) return this.base.act(obs, rng);
    const { belief, hand } = this;
    const { d, seat } = obs;
    const handId = handIdOf(d);
    if (handId !== this.handId) hand.look(d.dealt.subarray(seat * 3, seat * 3 + 3), rng);
    this.handId = handId;
    for (let i = 0; i < d.rounds * 2 + d.inRound; i++) hand.seePlayed(d.played[i]);
    belief.d.copyFrom(d);
    belief.seat = seat;
    belief.nLegal = obs.nLegal;
    for (let i = seat * 3; i < seat * 3 + 3; i++) belief.d.hand[i] = hand.believed(d.hand[i]);
    for (let i = 0; i < obs.nLegal; i++) belief.legal[i] = hand.believed(obs.legal[i]);
    belief.tally = hand.tally(obs.myTally());
    return hand.real(this.base.act(belief, rng));
  }
}

register("beginner", (params) => new BeginnerBot(params));
