/**
 * Bots with distinct styles, for a diverse pool and a ladder of difficulty (Elo tiers):
 *
 * - maniac: sings the biggest call it can and accepts everything; plays its best card.
 * - passive: never sings, folds to every call, plays its best card. The floor below random.
 * - scorekeeper: decides on the win-chance tables, but its bars move with the score: careful
 *   when ahead, reckless when behind.
 * - mirror: adapts to the rival over the match (`Memory`): calls more against a rival that
 *   sings often or bluffs, bluffs more against one that folds.
 * - noisy: any bot (`base`, a BotSpec as JSON) that plays a random legal move with chance
 *   `epsilon`: a difficulty knob for the same strategy.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, NOBODY } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";
import { envidoChance, trucoChance } from "./odds.ts";
import { Memory, MEMORY } from "./rl.ts";
import { SmartBot } from "./smart.ts";

/** My strongest card in hand by truco rank. */
function bestCard(obs: Observation): number {
  let best = -1;
  for (let i = 0; i < obs.nLegal; i++) {
    const a = obs.legal[i];
    if (a < A.ENVIDO && (best < 0 || RANK[a] > RANK[best])) best = a;
  }
  return best;
}

function legal(obs: Observation, ...actions: number[]): number {
  for (const a of actions) if (obs.isLegal(a)) return a;
  return -1;
}

export class ManiacBot implements Bot {
  readonly name = "maniac";
  act(obs: Observation): number {
    const a = legal(obs, A.FALTA_ENVIDO, A.VALE_CUATRO, A.RETRUCO, A.TRUCO, A.QUIERO);
    return a >= 0 ? a : bestCard(obs);
  }
}

export class PassiveBot implements Bot {
  readonly name = "passive";
  act(obs: Observation): number {
    const a = legal(obs, A.NO_QUIERO);
    if (a >= 0) return a;
    const c = bestCard(obs);
    return c >= 0 ? c : obs.legal[0];
  }
}

/** Bars on the win-chance tables, shifted by `shift` (negative: bolder). */
function decide(obs: Observation, rng: Rng, cards: SmartBot, shift: number, bluff: number): number {
  const d = obs.d;
  const seat = obs.seat;
  const answering = d.phase === ANSWERING && d.answerableChanter() !== seat;
  const envidoOpen =
    obs.isLegal(A.ENVIDO) || obs.isLegal(A.REAL_ENVIDO) || obs.isLegal(A.FALTA_ENVIDO);
  const pe = envidoOpen || d.envidoPending !== NOBODY ? envidoChance(d, seat, obs.myTally()) : 0;
  const pt = trucoChance(d, seat);
  if (answering) {
    const onEnvido = d.envidoPending !== NOBODY && d.envidoPending !== seat;
    const p = onEnvido ? pe : pt;
    if (onEnvido && p > 0.85 + shift && obs.isLegal(A.REAL_ENVIDO)) return A.REAL_ENVIDO;
    if (!onEnvido && p > 0.8 + shift) {
      const raise = legal(obs, A.RETRUCO, A.VALE_CUATRO);
      if (raise >= 0) return raise;
    }
    return p > (onEnvido ? 0.55 : 0.35) + shift ? A.QUIERO : A.NO_QUIERO;
  }
  if (envidoOpen && (pe > 0.6 + shift || rng.next() < bluff / 3)) {
    const e = legal(obs, pe > 0.95 + shift ? A.FALTA_ENVIDO : A.ENVIDO, A.ENVIDO, A.REAL_ENVIDO);
    if (e >= 0) return e;
  }
  const t = legal(obs, A.TRUCO, A.RETRUCO, A.VALE_CUATRO);
  if (t >= 0 && (pt > 0.7 + shift || rng.next() < bluff)) return t;
  return cards.cardFor(obs);
}

export class ScorekeeperBot implements Bot {
  readonly name = "scorekeeper";
  private readonly cards = new SmartBot({ lead1: "low", lead2: "low" });
  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    // Ahead by 10: bars 0.15 higher; behind by 10: 0.15 lower and bluffs three times as much.
    const lead = (d.liveScore(obs.seat) - d.liveScore(obs.rival)) / 10;
    const shift = Math.max(-0.25, Math.min(0.25, 0.15 * lead));
    const bluff = Math.max(0.02, 0.1 - 0.1 * lead);
    return decide(obs, rng, this.cards, shift, bluff);
  }
}

export class MirrorBot implements Bot {
  readonly name = "mirror";
  private readonly cards = new SmartBot({ lead1: "low", lead2: "low" });
  private readonly memory = new Memory();
  private readonly x = new Float32Array(MEMORY);
  reset(): void {
    this.memory.reset();
  }
  act(obs: Observation, rng: Rng): number {
    this.memory.see(obs);
    this.memory.write(this.x, 0);
    const [, singsTruco, , folds, weakTruco] = this.x;
    // A rival that sings a lot or bluffs: call wider. One that folds: bluff more.
    const shift = -0.2 * (singsTruco - 0.25) - 0.3 * (weakTruco - 0.25);
    const bluff = Math.max(0, Math.min(0.5, folds - 0.1));
    return decide(obs, rng, this.cards, shift, bluff);
  }
}

export class NoisyBot implements Bot {
  readonly name: string;
  private readonly base: Bot;
  private readonly epsilon: number;
  constructor(params: Params) {
    const spec = JSON.parse(String(params.base ?? '{"family":"random"}')) as BotSpec;
    this.base = build(spec);
    this.epsilon = Number(params.epsilon ?? 0.1);
    this.name = `noisy(${spec.name ?? spec.family})`;
  }
  reset(): void {
    this.base.reset?.();
  }
  act(obs: Observation, rng: Rng): number {
    // The base sees every move so a stateful base keeps its memory.
    const a = this.base.act(obs, rng);
    return rng.next() < this.epsilon ? obs.legal[rng.int(obs.nLegal)] : a;
  }
}

register("maniac", () => new ManiacBot());
register("passive", () => new PassiveBot());
register("scorekeeper", () => new ScorekeeperBot());
register("mirror", () => new MirrorBot());
register("noisy", (params) => new NoisyBot(params));
