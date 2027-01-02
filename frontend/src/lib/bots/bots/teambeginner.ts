/**
 * The `team-beginner` family: the team net (`teamdeep.ts`) with a beginner's mistakes, for the
 * levels under the champion with partners. The same ones as one against one (`beginner.ts`), and
 * never a move at random (docs/adr/2026-12-28-weaker-bots-forget-and-misjudge.md). Its params are
 * the net's own and:
 *
 * - `forget`: "rival" (how the rivals played in the earlier hands), "score", "played" and "said",
 *   joined by "+". Never the signals it noticed.
 * - `loose`, `floor`, `misjudge` and `miscount`: as in `beginner.ts`. A net that sees its
 *   partners' cards gets those wrong too.
 *
 * What it gets wrong stays with it: the signals it makes are of the cards it really has, since its
 * partners may be people. What its partners' cards make sure isn't folded either, whatever it
 * believes of its own.
 */

import { NO_QUIERO as SAY_NO, QUIERO } from "../sim/actions.ts";
import { NOBODY, type TeamTable } from "../sim/teamTable.ts";
import type { Rng } from "../sim/rng.ts";
import type { Params } from "./bot.ts";
import type { DeepNet } from "./deep.ts";
import { Doubt, forgotten, Misjudgement } from "./mistakes.ts";
import {
  registerTeam,
  sureEnvido,
  surelyWon,
  TeamObservation,
  type SignalLayer,
  type TeamBot,
} from "./team.ts";
import {
  forgetTeam,
  SHARED_INPUTS,
  TEAM_FORGETS,
  teamActionOf,
  TeamDeepBot,
  teamParts,
  type TeamForgets,
} from "./teamdeep.ts";

/** Which hand this is: the score changes every one. */
const handIdOf = (m: TeamTable) => (m.scores[0] * 64 + m.scores[1]) * 8 + m.opener;

/** The net, without some of what it reads and not always choosing its favourite. */
class ForgetfulTeamBot extends TeamDeepBot {
  private readonly forgets: TeamForgets[];
  private readonly forgetsRival: boolean;
  private readonly doubt: Doubt;
  private handId = -1;

  constructor(net: DeepNet, layer: SignalLayer, params: Params) {
    super(net, layer);
    const what = forgotten(params, [...TEAM_FORGETS, "rival"]);
    this.forgets = TEAM_FORGETS.filter((f) => what.includes(f));
    this.forgetsRival = what.includes("rival");
    this.doubt = new Doubt(params);
  }

  override reset(): void {
    super.reset();
    this.handId = -1;
  }

  override think(obs: TeamObservation): number {
    const handId = handIdOf(obs.m);
    if (this.forgetsRival && handId !== this.handId) this.habits.reset();
    this.handId = handId;
    const moves = super.think(obs);
    if (this.forgets.length) {
      forgetTeam(this.x, obs.m, this.forgets);
      this.net.forward(this.x, null, this.mask, this.p);
    }
    return moves;
  }

  /** Its move, the signals apart. */
  decide(obs: TeamObservation, rng: Rng): number {
    this.think(obs);
    return teamActionOf(obs, this.doubt.choose(this.best(), this.p, this.mask, rng), this.slots);
  }
}

/** The hand as the bot believes it is. */
class Belief extends TeamObservation {
  tally = 0;
  override myTally(): number {
    return this.tally;
  }
}

export class TeamBeginnerBot implements TeamBot {
  readonly name = "team-beginner";
  readonly signal?: TeamBot["signal"];
  private readonly net: ForgetfulTeamBot;
  private readonly share: boolean;
  /** What it believes in each seat, since one bot may play several, and since which hand. */
  private readonly hands: { hand: Misjudgement; handId: number }[];
  private readonly belief = new Belief();

  constructor(params: Params) {
    const [net, layer] = teamParts(params);
    this.net = new ForgetfulTeamBot(net, layer, params);
    this.share = net.shape.inputs === SHARED_INPUTS;
    this.hands = Array.from({ length: 6 }, () => ({ hand: new Misjudgement(params), handId: -1 }));
    this.signal = this.net.signal;
  }

  reset(): void {
    this.net.reset();
    for (const seat of this.hands) seat.handId = -1;
  }

  act(obs: TeamObservation, rng: Rng): number {
    const signal = this.net.layer.send(obs, rng);
    if (signal >= 0) return signal;
    const { hand } = this.hands[obs.seat];
    if (!hand.any) return this.net.decide(obs, rng);
    return hand.real(this.net.decide(this.believe(obs, rng), rng));
  }

  private believe(obs: TeamObservation, rng: Rng): TeamObservation {
    const { belief, share } = this;
    const { m, seat } = obs;
    const { hand } = this.hands[seat];
    const handId = handIdOf(m);
    if (handId !== this.hands[seat].handId) {
      const mates = share ? Array.from(obs.mateHand).filter((c) => c >= 0) : [];
      hand.look([...m.dealt.subarray(seat * 3, seat * 3 + 3), ...mates], rng);
    }
    this.hands[seat].handId = handId;
    for (let i = 0; i < m.nPlayed; i++) hand.seePlayed(m.played[i]);
    belief.m.copyFrom(m);
    belief.seat = seat;
    for (let i = seat * 3; i < seat * 3 + 3; i++) belief.m.hand[i] = hand.believed(m.hand[i]);
    belief.tally = hand.tally(obs.myTally());
    for (let i = 0; i < obs.mateHand.length; i++)
      belief.mateHand[i] = hand.believed(obs.mateHand[i]);
    for (let s = seat & 1; s < m.players; s += 2)
      if (s !== seat) belief.mateTally[s] = hand.tally(obs.mateTally[s]);
    belief.nSeen = obs.nSeen;
    for (let k = 0; k < obs.nSeen; k++) {
      belief.seenSeat[k] = obs.seenSeat[k];
      belief.seenSignal[k] = obs.seenSignal[k];
      belief.seenRound[k] = obs.seenRound[k];
    }
    // `observeTeam` sees to what its own cards make sure.
    const envido = m.envidoPending !== NOBODY;
    const sure =
      share &&
      obs.isLegal(SAY_NO) &&
      obs.isLegal(QUIERO) &&
      (envido ? sureEnvido(obs, true) : surelyWon(obs, true));
    belief.nLegal = 0;
    for (let i = 0; i < obs.nLegal; i++)
      if (!sure || obs.legal[i] !== SAY_NO)
        belief.legal[belief.nLegal++] = hand.believed(obs.legal[i]);
    return belief;
  }
}

registerTeam("team-beginner", (params) => new TeamBeginnerBot(params));
