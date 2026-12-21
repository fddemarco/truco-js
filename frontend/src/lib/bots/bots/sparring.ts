/**
 * Sparring partners: basic bots whose styles the pool lacked, each built to break one habit
 * the strong bots may have learned from honest singers (notes 0011, 0014: what a canto means
 * depends on who sings it).
 *
 * - trampero (trapper): canto meaning turned upside down. With a strong hand it stays quiet
 *   and waits for the rival's truco to raise it, or sings late once a ronda is won; with a
 *   weak hand it sings truco early as a bluff. Envido the same way: a big tanto waits for the
 *   rival to sing and then raises, a small one bluffs an envido now and then.
 * - calculista (calculator): never sings blind. It leads its lowest card to see the rival's,
 *   then counts every hand the rival can hold (`locks.ts`) and sings, raises or pays only on
 *   the exact share it wins. Honest and late: the opposite of a bluffer.
 * - shover: the envido is its game. Real envido or falta envido on most hands (falta when
 *   the falta is cheap for it or when it is far behind), raises any envido, and plays the
 *   truco tight and honest.
 * - camaleon (chameleon): changes style every few manos (maniac, cauteloso, trampero,
 *   sheriff), so a reader of the rival's past manos keeps meeting someone else.
 * - derecho (straight): a human's style from three partidos that beat the champion (note
 *   0067). Its envido raises are honest (real envido only with 27 or more) while its truco
 *   bluffs: once a ronda is won it sings on most hands. The champion paid every such raise
 *   with 21 to 27, because its pool's raisers (shover, mentiroso) bluff them.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, NOBODY } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type Params } from "./bot.ts";
import { solve } from "./locks.ts";
import type { Observation } from "./obs.ts";
import { PRESETS, STYLES } from "./threshold.ts";
import { SmartBot } from "./smart.ts";

function firstLegal(obs: Observation, ...actions: number[]): number {
  for (const a of actions) if (obs.isLegal(a)) return a;
  return -1;
}

/** My cards in hand by truco rank, strongest first. */
function ranks(obs: Observation, cards: Int8Array): number {
  const n = obs.myCards(cards);
  for (let i = 1; i < n; i++) {
    for (let j = i; j > 0 && RANK[cards[j]] > RANK[cards[j - 1]]; j--) {
      const t = cards[j];
      cards[j] = cards[j - 1];
      cards[j - 1] = t;
    }
  }
  return n;
}

/** Whether `seat` is answering a canto now, and which. */
function answeringWhat(obs: Observation): "envido" | "truco" | null {
  const d = obs.d;
  if (d.phase !== ANSWERING || d.answerableChanter() === obs.seat) return null;
  return d.envidoPending !== NOBODY ? "envido" : "truco";
}

/** Hand strength in truco ranks (two best cards count), 0-28. */
function handPower(obs: Observation, cards: Int8Array): number {
  const n = ranks(obs, cards);
  if (n === 0) return 0;
  const d = obs.d;
  const best = RANK[cards[0]];
  const second = n > 1 ? RANK[cards[1]] : 0;
  if (d.rondas > 0 && d.results[0] === obs.seat) return best + 10; // one ronda in the bag
  if (d.rondas > 0 && d.results[0] !== obs.seat) return second ? second : best - 6;
  return best + second;
}

export class TramperoBot implements Bot {
  readonly name = "trampero";
  private readonly cards = new Int8Array(3);
  private readonly play = new SmartBot({ lead1: "low", lead2: "low" });
  private readonly bluff: number;
  private readonly envidoBluff: number;
  constructor(params: Params = {}) {
    this.bluff = Number(params.bluff ?? 0.6);
    this.envidoBluff = Number(params.envido_bluff ?? this.bluff / 2);
  }
  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    const tanto = obs.myTanto();
    const power = handPower(obs, this.cards);
    const strong = power >= 22; // e.g. a brava and a three, or a ronda won with a good card
    const weak = power <= 14;
    const what = answeringWhat(obs);
    if (what === "envido") {
      if (tanto >= 29) {
        const raise = firstLegal(obs, A.REAL_ENVIDO, A.FALTA_ENVIDO);
        if (raise >= 0) return raise;
      }
      return tanto >= 25 ? A.QUIERO : A.NO_QUIERO;
    }
    if (what === "truco") {
      // The trap springs: the rival sang into a strong hand.
      if (strong) {
        const raise = firstLegal(obs, A.RETRUCO, A.VALE_CUATRO);
        return raise >= 0 ? raise : A.QUIERO;
      }
      return power >= 17 ? A.QUIERO : A.NO_QUIERO;
    }
    // My turn. Envido: a big tanto waits (unless I'm the pie, the last to speak); a small
    // one bluffs sometimes.
    if (obs.isLegal(A.ENVIDO)) {
      const pie = d.mano !== obs.seat;
      if ((tanto >= 30 && pie) || (tanto <= 22 && rng.next() < this.envidoBluff)) return A.ENVIDO;
    }
    const truco = firstLegal(obs, A.TRUCO, A.RETRUCO, A.VALE_CUATRO);
    if (truco >= 0) {
      if (weak && d.rondas === 0 && rng.next() < this.bluff) return truco; // the early bluff
      if (strong && d.rondas >= 1) return truco; // the late value bet
    }
    return this.play.cardFor(obs);
  }
}

export class CalculistaBot implements Bot {
  readonly name = "calculista";
  private readonly cards = new Int8Array(3);
  act(obs: Observation): number {
    const d = obs.d;
    const n = ranks(obs, this.cards);
    const tanto = obs.myTanto();
    const what = answeringWhat(obs);
    if (what === "envido") return tanto >= 28 ? A.QUIERO : A.NO_QUIERO;
    if (obs.isLegal(A.ENVIDO) && tanto >= 29 && what === null) return A.ENVIDO;
    const s = solve(obs);
    const p = s.hands > 0 ? s.wins / s.hands : -1;
    if (what === "truco") {
      if (p < 0) return RANK[this.cards[0]] >= 11 ? A.QUIERO : A.NO_QUIERO; // blind: a brava pays
      if (p >= 0.85) {
        const raise = firstLegal(obs, A.RETRUCO, A.VALE_CUATRO);
        if (raise >= 0) return raise;
      }
      return p >= 0.45 ? A.QUIERO : A.NO_QUIERO;
    }
    const truco = firstLegal(obs, A.TRUCO, A.RETRUCO, A.VALE_CUATRO);
    if (truco >= 0 && p >= 0.75) return truco;
    if (s.card >= 0) return s.card;
    // Card play: lead low to see the rival's card; answer with the cheapest winner.
    if (d.inRonda === 0) return d.rondas === 0 ? this.cards[n - 1] : this.cards[0];
    const toBeat = RANK[d.played[d.rondas * 2]];
    for (let i = n - 1; i >= 0; i--) if (RANK[this.cards[i]] > toBeat) return this.cards[i];
    return this.cards[n - 1];
  }
}

export class ShoverBot implements Bot {
  readonly name = "shover";
  private readonly play = new SmartBot({ lead1: "high", lead2: "low" });
  private readonly cards = new Int8Array(3);
  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    const tanto = obs.myTanto();
    const me = obs.seat;
    const behind = d.liveScore(obs.rival) - d.liveScore(me);
    // The falta is cheap when it would hand the rival few points, or worth it far behind.
    const top = Math.max(d.liveScore(0), d.liveScore(1));
    const risk = top <= d.target >> 1 ? d.target - d.liveScore(obs.rival) : d.target - top;
    const faltaCheap = risk <= 6 || behind >= 10;
    const what = answeringWhat(obs);
    if (what === "envido") {
      if (tanto >= 27 || (tanto >= 23 && rng.next() < 0.5)) {
        const raise = firstLegal(obs, faltaCheap ? A.FALTA_ENVIDO : A.REAL_ENVIDO, A.REAL_ENVIDO);
        if (raise >= 0) return raise;
      }
      return tanto >= 24 ? A.QUIERO : A.NO_QUIERO;
    }
    if (obs.isLegal(A.REAL_ENVIDO) || obs.isLegal(A.ENVIDO)) {
      if (tanto >= 30 && faltaCheap && obs.isLegal(A.FALTA_ENVIDO)) return A.FALTA_ENVIDO;
      if (tanto >= 24 || rng.next() < 0.45) {
        const call = firstLegal(obs, A.REAL_ENVIDO, A.ENVIDO);
        if (call >= 0) return call;
      }
    }
    // The truco: tight and honest, by the best card left.
    const n = ranks(obs, this.cards);
    const best = n > 0 ? RANK[this.cards[0]] : 0;
    if (what === "truco") return best >= 11 ? A.QUIERO : A.NO_QUIERO;
    if (obs.isLegal(A.TRUCO) && best >= 12) return A.TRUCO;
    return this.play.cardFor(obs);
  }
}

export class DerechoBot implements Bot {
  readonly name = "derecho";
  private readonly cards = new Int8Array(3);
  private readonly play = new SmartBot({ lead1: "low", lead2: "low" });
  private readonly bluff: number;
  /** `warm`: the trap that person describes. For the first `warm` manos it sings envido on
   * low tantos and folds when it's raised, so it looks like an envido thief; from the start, a
   * tanto of 27 or more never sings first and waits for the rival's envido to raise it. 0 (the
   * default) is plain derecho. */
  private readonly warm: number;
  private manos = 0;
  private lastKey = -1;
  constructor(params: Params = {}) {
    this.bluff = Number(params.bluff ?? 0.6);
    this.warm = Number(params.warm ?? 0);
  }
  reset(): void {
    this.manos = 0;
    this.lastKey = -1;
  }
  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    const tanto = obs.myTanto();
    const power = handPower(obs, this.cards);
    const what = answeringWhat(obs);
    const key = (d.scores[0] * 64 + d.scores[1]) * 2 + d.mano;
    if (key !== this.lastKey) {
      if (this.lastKey >= 0) this.manos++;
      this.lastKey = key;
    }
    if (what === "envido") {
      // A plain envido is raised only with a real tanto; a raise is paid only with one.
      // envidoCalls holds call - ENVIDO: 0 is a plain envido.
      const raised = d.envidoLen > 0 && d.envidoCalls[d.envidoLen - 1] !== 0;
      if (!raised && tanto >= 27) {
        const raise = firstLegal(obs, A.REAL_ENVIDO);
        if (raise >= 0) return raise;
      }
      return tanto >= (raised ? 28 : 24) ? A.QUIERO : A.NO_QUIERO;
    }
    if (what === "truco") {
      if (power >= 23) {
        const raise = firstLegal(obs, A.RETRUCO, A.VALE_CUATRO);
        if (raise >= 0) return raise;
      }
      return power >= 18 ? A.QUIERO : A.NO_QUIERO;
    }
    if (obs.isLegal(A.ENVIDO)) {
      if (this.warm > 0) {
        const pie = d.mano !== obs.seat;
        if (tanto >= 27) {
          if (pie && tanto >= 30) return A.ENVIDO; // the last chance to sing it
        } else if (tanto >= 26) return A.ENVIDO;
        else if (tanto < 24 && rng.next() < (this.manos < this.warm ? 0.6 : 0.25)) return A.ENVIDO;
      } else if (tanto >= 26 || (tanto <= 7 && rng.next() < 0.15)) return A.ENVIDO;
    }
    const truco = firstLegal(obs, A.TRUCO, A.RETRUCO, A.VALE_CUATRO);
    if (truco >= 0) {
      const wonFirst = d.rondas > 0 && d.results[0] === obs.seat;
      if (power >= 21 || (wonFirst && truco === A.TRUCO && rng.next() < this.bluff)) return truco;
    }
    return this.play.cardFor(obs);
  }
}

/** The styles camaleon cycles through. */
const PHASES = ["maniac", "cauteloso", "trampero", "sheriff"];

export class CamaleonBot implements Bot {
  readonly name = "camaleon";
  private readonly styles: Bot[];
  private readonly every: number;
  private manos = 0;
  private lastKey = -1;
  constructor(params: Params = {}) {
    this.every = Number(params.every ?? 3);
    const specs = [...PRESETS, ...STYLES];
    this.styles = PHASES.map((name) => {
      const spec = specs.find((s) => s.name === name);
      return build(spec ?? { family: name });
    });
  }
  reset(): void {
    this.manos = 0;
    this.lastKey = -1;
  }
  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    // A new mano: the score or the mano changed since the last move I saw.
    const key = (d.scores[0] * 64 + d.scores[1]) * 2 + d.mano;
    if (key !== this.lastKey) {
      if (this.lastKey >= 0) this.manos++;
      this.lastKey = key;
    }
    const style = Math.floor(this.manos / this.every) % this.styles.length;
    return this.styles[style].act(obs, rng);
  }
}

register("trampero", (params) => new TramperoBot(params));
register("calculista", () => new CalculistaBot());
register("shover", () => new ShoverBot());
register("camaleon", (params) => new CamaleonBot(params));
register("derecho", (params) => new DerechoBot(params));
