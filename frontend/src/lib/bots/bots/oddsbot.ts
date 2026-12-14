/**
 * Decides every canto on the chance of winning it (`odds.ts` tables) instead of card
 * thresholds: sing, accept or raise when the chance clears that decision's bar; bluff the
 * truco now and then. Card play and the score logic are the smart bot's.
 */

import * as A from "../sim/actions.ts";
import { ANSWERING, NOBODY } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { register, type Bot, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";
import { envidoChance, envidoChance2, trucoChance, trucoChance2 } from "./odds.ts";
import { SmartBot } from "./smart.ts";

export type OddsSettings = {
  envido_sing: number;
  envido_accept: number;
  envido_raise: number;
  falta: number;
  envido_bluff: number;
  truco_sing: number;
  truco_accept: number;
  truco_raise: number;
  bluff: number;
  score_logic: number;
  lead1: "high" | "mid" | "low";
  lead2: "high" | "low";
  /** 1: the v1 tables (cards only); 2: v2, which also read the rival's cantos. */
  tables: number;
};

/** Pot odds as a start: quiero at a 2-for-1 bet breaks even at 1/3 (12.2, Anexo B). */
export const ODDS_DEFAULTS: OddsSettings = {
  envido_sing: 0.55,
  envido_accept: 0.4,
  envido_raise: 0.8,
  falta: 0.95,
  envido_bluff: 0.1,
  truco_sing: 0.65,
  truco_accept: 0.35,
  truco_raise: 0.8,
  bluff: 0.3,
  score_logic: 1,
  lead1: "low",
  lead2: "high",
  tables: 1,
};

export class OddsBot implements Bot {
  readonly name = "odds";
  readonly s: OddsSettings;
  private readonly cards: SmartBot;

  constructor(params: Params = {}) {
    this.s = { ...ODDS_DEFAULTS, ...(params as Partial<OddsSettings>) };
    this.cards = new SmartBot({ lead1: this.s.lead1, lead2: this.s.lead2 });
  }

  act(obs: Observation, rng: Rng): number {
    const s = this.s;
    const d = obs.d;
    const seat = obs.seat;
    const chanter = d.phase === ANSWERING ? d.answerableChanter() : NOBODY;
    const answering = chanter !== NOBODY && chanter !== seat;
    const rivalLacks = d.target - d.liveScore(obs.rival);
    const envidoOpen =
      obs.isLegal(A.ENVIDO) || obs.isLegal(A.REAL_ENVIDO) || obs.isLegal(A.FALTA_ENVIDO);
    const v2 = s.tables === 2;
    const pe =
      envidoOpen || d.envidoPending !== NOBODY
        ? (v2 ? envidoChance2 : envidoChance)(d, seat, obs.myTanto())
        : 0;
    const pt = (v2 ? trucoChance2 : trucoChance)(d, seat);
    const envidoCall = (p: number) =>
      p >= s.falta && obs.isLegal(A.FALTA_ENVIDO)
        ? A.FALTA_ENVIDO
        : obs.isLegal(A.ENVIDO)
          ? A.ENVIDO
          : obs.isLegal(A.REAL_ENVIDO)
            ? A.REAL_ENVIDO
            : obs.isLegal(A.FALTA_ENVIDO) && p >= s.falta
              ? A.FALTA_ENVIDO
              : -1;
    const trucoCall = obs.isLegal(A.TRUCO + d.trucoLevel) ? A.TRUCO + d.trucoLevel : -1;

    if (answering && d.envidoPending !== NOBODY) {
      if (pe >= s.envido_raise) {
        const raise = envidoCall(pe);
        if (raise >= 0) return raise;
      }
      if (s.score_logic && d.envidoValue(false, chanter) >= rivalLacks) return A.QUIERO;
      return pe >= s.envido_accept ? A.QUIERO : A.NO_QUIERO;
    }
    const wantsEnvido = envidoOpen && (pe >= s.envido_sing || rng.next() < s.envido_bluff);
    if (answering) {
      if (wantsEnvido) {
        const call = envidoCall(pe);
        if (call >= 0) return call; // el envido está primero (11.11)
      }
      if (trucoCall >= 0 && pt >= s.truco_raise) return trucoCall;
      if (s.score_logic && d.trucoAccepted + 1 >= rivalLacks) return A.QUIERO;
      return pt >= s.truco_accept ? A.QUIERO : A.NO_QUIERO;
    }
    if (wantsEnvido) {
      const call = envidoCall(pe);
      if (call >= 0) return call;
    }
    if (trucoCall >= 0) {
      const bar = trucoCall === A.TRUCO ? s.truco_sing : s.truco_raise;
      if (pt >= bar || (trucoCall === A.TRUCO && rng.next() < s.bluff)) return trucoCall;
    }
    return this.cards.cardFor(obs);
  }
}

register("odds", (params) => new OddsBot(params));
