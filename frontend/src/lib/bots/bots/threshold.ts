/**
 * The server's local strategy (`backend/app/bots/strategy.py`), strict one against one: cantos
 * by thresholds on the tanto and on the best card left, a card order, and a bluff rate. Its
 * params are `BotSettings`, and PRESETS are the server's five presets.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, NOBODY } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { register, type Bot, type BotSpec, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";

export type Settings = {
  card_order: "strongest_first" | "weakest_first" | "cheapest_winner" | "random";
  envido_sing: Policy;
  envido_sing_threshold: number;
  envido_call: "envido" | "real_envido" | "falta_envido";
  envido_accept: Policy;
  envido_accept_threshold: number;
  envido_raise_threshold: number | null;
  truco_sing: Policy;
  truco_sing_threshold: number;
  truco_accept: Policy;
  truco_accept_threshold: number;
  truco_raise_threshold: number | null;
  bluff: number;
};
type Policy = "always" | "never" | "threshold";

export const DEFAULTS: Settings = {
  card_order: "strongest_first",
  envido_sing: "threshold",
  envido_sing_threshold: 27,
  envido_call: "envido",
  envido_accept: "threshold",
  envido_accept_threshold: 25,
  envido_raise_threshold: null,
  truco_sing: "threshold",
  truco_sing_threshold: 11,
  truco_accept: "threshold",
  truco_accept_threshold: 10,
  truco_raise_threshold: null,
  bluff: 0,
};

/** The server's presets (`backend/app/bots/settings.py`). */
export const PRESETS: BotSpec[] = [
  { family: "threshold", name: "prolijo", params: {} },
  {
    family: "threshold",
    name: "envidioso",
    params: {
      envido_sing: "always",
      envido_accept: "always",
      envido_raise_threshold: 28,
      truco_sing_threshold: 12,
      truco_accept_threshold: 11,
    },
  },
  {
    family: "threshold",
    name: "cauteloso",
    params: {
      card_order: "weakest_first",
      envido_sing: "never",
      envido_accept: "never",
      truco_sing_threshold: 13,
      truco_accept_threshold: 12,
    },
  },
  {
    family: "threshold",
    name: "mentiroso",
    params: {
      card_order: "random",
      envido_sing_threshold: 21,
      envido_call: "real_envido",
      envido_accept_threshold: 22,
      truco_sing_threshold: 12,
      truco_accept_threshold: 8,
      truco_raise_threshold: 12,
      bluff: 0.5,
    },
  },
  {
    family: "threshold",
    name: "ahorrativo",
    params: {
      card_order: "cheapest_winner",
      envido_sing_threshold: 28,
      envido_accept_threshold: 27,
      envido_raise_threshold: 31,
      truco_sing_threshold: 12,
      truco_raise_threshold: 13,
    },
  },
];

/** Threshold styles beyond the presets, from the bot lab: `caller` pays to see, `sheriff`
 * punishes bluffs (note 0001: the presets fold too often). */
export const STYLES: BotSpec[] = [
  {
    family: "threshold",
    name: "caller",
    params: {
      card_order: "cheapest_winner",
      envido_accept_threshold: 20,
      truco_accept_threshold: 1,
    },
  },
  {
    family: "threshold",
    name: "sheriff",
    params: {
      card_order: "cheapest_winner",
      envido_accept_threshold: 24,
      envido_raise_threshold: 30,
      truco_accept_threshold: 4,
      truco_raise_threshold: 13,
    },
  },
];

const CALL = { envido: A.ENVIDO, real_envido: A.REAL_ENVIDO, falta_envido: A.FALTA_ENVIDO };

function decide(policy: Policy, value: number, threshold: number): boolean {
  return policy === "always" ? true : policy === "never" ? false : value >= threshold;
}

export class ThresholdBot implements Bot {
  readonly name = "threshold";
  readonly s: Settings;
  private readonly cards = new Int8Array(3);

  constructor(params: Params = {}) {
    this.s = { ...DEFAULTS, ...(params as Partial<Settings>) };
  }

  act(obs: Observation, rng: Rng): number {
    const s = this.s;
    const d = obs.d;
    const seat = obs.seat;
    const n = obs.myCards(this.cards);
    let best = 0;
    for (let i = 0; i < n; i++) if (RANK[this.cards[i]] > best) best = RANK[this.cards[i]];
    const tanto = obs.myTanto();
    const chanter = d.phase === ANSWERING ? d.answerableChanter() : NOBODY;
    const answering = chanter !== NOBODY && chanter !== seat;
    const envidoCall = this.envidoCall(obs);
    const trucoCall = obs.isLegal(A.TRUCO + d.trucoLevel) ? A.TRUCO + d.trucoLevel : -1;

    if (answering && d.envidoPending !== NOBODY) {
      if (envidoCall >= 0 && s.envido_raise_threshold !== null && tanto >= s.envido_raise_threshold)
        return envidoCall;
      return decide(s.envido_accept, tanto, s.envido_accept_threshold) ? A.QUIERO : A.NO_QUIERO;
    }
    const wantsEnvido = decide(s.envido_sing, tanto, s.envido_sing_threshold);
    if (answering) {
      if (envidoCall >= 0 && wantsEnvido) return envidoCall; // el envido está primero (11.11)
      if (trucoCall >= 0 && s.truco_raise_threshold !== null && best >= s.truco_raise_threshold)
        return trucoCall;
      return decide(s.truco_accept, best, s.truco_accept_threshold) ? A.QUIERO : A.NO_QUIERO;
    }
    if (envidoCall >= 0 && wantsEnvido) return envidoCall;
    if (trucoCall >= 0) {
      const sing =
        trucoCall === A.TRUCO
          ? decide(s.truco_sing, best, s.truco_sing_threshold) ||
            (s.truco_sing === "threshold" && rng.next() < s.bluff)
          : s.truco_raise_threshold !== null && best >= s.truco_raise_threshold;
      if (sing) return trucoCall;
    }
    return this.chooseCard(obs, n, rng);
  }

  private envidoCall(obs: Observation): number {
    const preferred = CALL[this.s.envido_call];
    if (obs.isLegal(preferred)) return preferred;
    for (let a = A.ENVIDO; a <= A.FALTA_ENVIDO; a++) if (obs.isLegal(a)) return a;
    return -1;
  }

  private chooseCard(obs: Observation, n: number, rng: Rng): number {
    const c = this.cards;
    const order = this.s.card_order;
    if (order === "random") return c[rng.int(n)];
    let lo = 0;
    let hi = 0;
    for (let i = 1; i < n; i++) {
      if (RANK[c[i]] < RANK[c[lo]]) lo = i;
      if (RANK[c[i]] >= RANK[c[hi]]) hi = i;
    }
    if (order === "strongest_first") return c[hi];
    if (order === "weakest_first") return c[lo];
    // Cheapest winner: beat the table's best card as cheaply as possible, else the lowest.
    const d = obs.d;
    if (d.inRonda === 0) return c[hi];
    const toBeat = RANK[d.played[d.rondas * 2]];
    let pick = -1;
    for (let i = 0; i < n; i++) {
      if (RANK[c[i]] > toBeat && (pick < 0 || RANK[c[i]] < RANK[c[pick]])) pick = i;
    }
    return c[pick >= 0 ? pick : lo];
  }
}

register("threshold", (params) => new ThresholdBot(params));
