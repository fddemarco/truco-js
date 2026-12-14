/**
 * Heuristic v2: the threshold strategy plus what it ignores.
 *
 * - Card play by ronda: what to lead in the first ronda (`lead1`) and after winning it
 *   (`lead2`); answering, the cheapest card that wins, or a parda when it is as good as a win
 *   (the first ronda, or after winning it: 7.6), else the lowest.
 * - Truco strength that counts the rondas: after winning the first ronda the best card is
 *   worth `won1_bonus` more; after losing it the second best card is what has to win.
 * - The score (`score_logic`): quiero when no quiero would hand the rival the partido anyway;
 *   falta envido from `falta_threshold`.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, NOBODY, PARDA } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { register, type Bot, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";

export type SmartSettings = {
  envido_sing_threshold: number;
  envido_call: "envido" | "real_envido" | "falta_envido";
  falta_threshold: number | null;
  envido_accept_threshold: number;
  envido_raise_threshold: number | null;
  truco_sing_threshold: number;
  truco_accept_threshold: number;
  truco_raise_threshold: number | null;
  won1_bonus: number;
  bluff: number;
  lead1: "high" | "mid" | "low";
  lead2: "high" | "low";
  score_logic: number;
};

/** The champion's tuned thresholds (note 0001) with the new behaviour switched on. */
export const SMART_DEFAULTS: SmartSettings = {
  envido_sing_threshold: 0,
  envido_call: "envido",
  falta_threshold: null,
  envido_accept_threshold: 27,
  envido_raise_threshold: 31,
  truco_sing_threshold: 11,
  truco_accept_threshold: 7,
  truco_raise_threshold: 14,
  won1_bonus: 2,
  bluff: 0.8,
  lead1: "high",
  lead2: "low",
  score_logic: 1,
};

const CALL = { envido: A.ENVIDO, real_envido: A.REAL_ENVIDO, falta_envido: A.FALTA_ENVIDO };

export class SmartBot implements Bot {
  readonly name = "smart";
  readonly s: SmartSettings;
  private readonly cards = new Int8Array(3);

  constructor(params: Params = {}) {
    this.s = { ...SMART_DEFAULTS, ...(params as Partial<SmartSettings>) };
  }

  act(obs: Observation, rng: Rng): number {
    const s = this.s;
    const d = obs.d;
    const seat = obs.seat;
    const n = this.sortedCards(obs);
    const strength = this.strength(obs, n);
    const tanto = obs.myTanto();
    const chanter = d.phase === ANSWERING ? d.answerableChanter() : NOBODY;
    const answering = chanter !== NOBODY && chanter !== seat;
    const envidoCall = this.envidoCall(obs, tanto);
    const trucoCall = obs.isLegal(A.TRUCO + d.trucoLevel) ? A.TRUCO + d.trucoLevel : -1;
    const rivalLacks = d.target - d.liveScore(obs.rival);

    if (answering && d.envidoPending !== NOBODY) {
      if (envidoCall >= 0 && s.envido_raise_threshold !== null && tanto >= s.envido_raise_threshold)
        return envidoCall;
      if (s.score_logic && d.envidoValue(false, chanter) >= rivalLacks) return A.QUIERO;
      return tanto >= s.envido_accept_threshold ? A.QUIERO : A.NO_QUIERO;
    }
    const wantsEnvido = tanto >= s.envido_sing_threshold;
    if (answering) {
      if (envidoCall >= 0 && wantsEnvido) return envidoCall; // el envido está primero (11.11)
      if (trucoCall >= 0 && s.truco_raise_threshold !== null && strength >= s.truco_raise_threshold)
        return trucoCall;
      if (s.score_logic && d.trucoAccepted + 1 >= rivalLacks) return A.QUIERO; // nothing to lose
      return strength >= s.truco_accept_threshold ? A.QUIERO : A.NO_QUIERO;
    }
    if (envidoCall >= 0 && wantsEnvido) return envidoCall;
    if (trucoCall >= 0) {
      const sing =
        trucoCall === A.TRUCO
          ? strength >= s.truco_sing_threshold || rng.next() < s.bluff
          : s.truco_raise_threshold !== null && strength >= s.truco_raise_threshold;
      if (sing) return trucoCall;
    }
    return this.chooseCard(obs, n);
  }

  /** The card this bot's card play picks now. */
  cardFor(obs: Observation): number {
    return this.chooseCard(obs, this.sortedCards(obs));
  }

  /** My cards in hand, strongest first; returns how many. */
  private sortedCards(obs: Observation): number {
    const c = this.cards;
    const n = obs.myCards(c);
    for (let i = 1; i < n; i++) {
      for (let j = i; j > 0 && RANK[c[j]] > RANK[c[j - 1]]; j--) {
        const t = c[j];
        c[j] = c[j - 1];
        c[j - 1] = t;
      }
    }
    return n;
  }

  /** The truco strength in ranks (1-14, more after winning a ronda). */
  private strength(obs: Observation, n: number): number {
    const d = obs.d;
    if (n === 0) return 0;
    const best = RANK[this.cards[0]];
    if (d.rondas === 0) return best;
    const first = d.results[0];
    if (first === obs.seat) return best + this.s.won1_bonus;
    if (first === PARDA) return best;
    return n >= 2 && d.rondas === 1 ? RANK[this.cards[1]] : best - 4;
  }

  private envidoCall(obs: Observation, tanto: number): number {
    const s = this.s;
    if (s.falta_threshold !== null && tanto >= s.falta_threshold && obs.isLegal(A.FALTA_ENVIDO)) {
      return A.FALTA_ENVIDO;
    }
    const preferred = CALL[s.envido_call];
    if (obs.isLegal(preferred)) return preferred;
    for (let a = A.ENVIDO; a <= A.FALTA_ENVIDO; a++) if (obs.isLegal(a)) return a;
    return -1;
  }

  private chooseCard(obs: Observation, n: number): number {
    const c = this.cards; // strongest first
    const d = obs.d;
    if (d.inRonda === 0) {
      if (d.rondas === 0) {
        const lead = this.s.lead1;
        return lead === "high" ? c[0] : lead === "low" ? c[n - 1] : c[n >> 1];
      }
      if (d.results[0] === obs.seat) return this.s.lead2 === "high" ? c[0] : c[n - 1];
      return c[0]; // after a parda (or a loss) this ronda decides: play the best
    }
    const toBeat = RANK[d.played[d.rondas * 2]];
    for (let i = n - 1; i >= 0; i--) if (RANK[c[i]] > toBeat) return c[i]; // cheapest winner
    // No winner: a parda is as good as a win in the first ronda (the next decides) and after
    // winning the first one (7.6).
    if (d.rondas === 0 || d.results[0] === obs.seat) {
      for (let i = n - 1; i >= 0; i--) if (RANK[c[i]] === toBeat) return c[i];
    }
    return c[n - 1];
  }
}

register("smart", (params) => new SmartBot(params));
