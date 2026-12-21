/**
 * Rule bots with a temperament: people's habits at the table that the other styles lack. Each
 * decides on the win-chance tables (`odds.ts`) with bars moved by four traits, 0 to 1:
 *
 * - risk: near the end the score changes how it bets. Losing, it sings, pays and goes for the
 *   falta on less; winning, it needs more. Early on the score changes nothing (`scorekeeper`
 *   shifts from the first mano instead).
 * - greed: with a strong hand it raises instead of paying, and sings instead of waiting.
 * - trap: how often a strong hand stays quiet, waiting for the rival to sing so it can raise.
 *   It speaks up in time: envido when nobody else can sing it, truco in the last ronda.
 * - bluff: how often it sings on a weak hand, more when losing near the end (with `risk`).
 *
 * All of them pay when refusing alone would lose the partido. `remador` comes back from behind,
 * `codicioso` presses every strong hand, `zorro` traps and bluffs.
 *
 * `faltero` is one trick on its own, found by a bot trained against the champion (note 0090):
 * falta envido at every chance, whatever its tanto, and an honest truco. It takes the points of
 * every refusal, so it beats whoever waits for a great tanto to pay.
 */

import * as A from "../sim/actions.ts";
import { ANSWERING, Duel, NOBODY } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { register, type Bot, type BotSpec, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";
import { envidoChance, trucoChance } from "./odds.ts";
import { SmartBot } from "./smart.ts";

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

function firstLegal(obs: Observation, ...actions: number[]): number {
  for (const a of actions) if (obs.isLegal(a)) return a;
  return -1;
}

/** How the partido stands for `seat` as its end nears: 0 early or level, 1 well ahead, -1 well
 * behind. It counts from 18 points on, in full from 26. */
export function standing(d: Duel, seat: number): number {
  const mine = d.liveScore(seat);
  const theirs = d.liveScore(1 - seat);
  const near = clamp((Math.max(mine, theirs) - (d.target - 12)) / 8, 0, 1);
  return near * clamp((mine - theirs) / 6, -1, 1);
}

/** A number from 0 to 1 fixed for the mano, so a trap set in it holds without any state (the
 * table rebuilds its bots between moves). */
function moodOf(obs: Observation): number {
  const d = obs.d;
  let h = (d.scores[0] * 31 + d.scores[1]) * 2 + d.mano;
  let cards = 0;
  for (let i = obs.seat * 3; i < obs.seat * 3 + 3; i++) cards += (d.dealt[i] + 1) ** 2;
  h = Math.imul(h * 4099 + cards, 2654435761);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
}

export class CaracterBot implements Bot {
  readonly name = "caracter";
  private readonly risk: number;
  private readonly greed: number;
  private readonly trap: number;
  private readonly bluff: number;
  private readonly cards = new SmartBot({ lead1: "low", lead2: "low" });
  private readonly scratch = new Duel();

  constructor(params: Params = {}) {
    this.risk = Number(params.risk ?? 0.5);
    this.greed = Number(params.greed ?? 0.5);
    this.trap = Number(params.trap ?? 0);
    this.bluff = Number(params.bluff ?? 0.05);
  }

  act(obs: Observation, rng: Rng): number {
    const d = obs.d;
    const seat = obs.seat;
    const at = standing(d, seat);
    // Bars move up to 0.25 either way with the score.
    const shift = 0.25 * this.risk * at;
    const press = 0.15 * this.greed;
    const trapping = moodOf(obs) < this.trap;
    const answering = d.phase === ANSWERING && d.answerableChanter() !== seat;

    if (answering && d.envidoPending !== NOBODY) {
      const p = envidoChance(d, seat, obs.myTanto());
      if (p > 0.85 + shift - press) {
        const big = p > 0.95 + shift || at < -0.5;
        const raise = firstLegal(obs, big ? A.FALTA_ENVIDO : A.REAL_ENVIDO, A.REAL_ENVIDO);
        if (raise >= 0) return raise;
      }
      return p > 0.5 + shift || this.refusingLoses(obs) ? A.QUIERO : A.NO_QUIERO;
    }
    if (answering) {
      const p = trucoChance(d, seat);
      if (p > 0.85 + shift - press) {
        const raise = firstLegal(obs, A.RETRUCO, A.VALE_CUATRO);
        if (raise >= 0) return raise;
      }
      return p > 0.35 + shift || this.refusingLoses(obs) ? A.QUIERO : A.NO_QUIERO;
    }

    const bluffs = rng.next() < this.bluff * (1 - 2 * this.risk * at);
    if (obs.isLegal(A.ENVIDO) || obs.isLegal(A.FALTA_ENVIDO)) {
      const p = envidoChance(d, seat, obs.myTanto());
      const rivalCanSing = d.mano === seat;
      const waits = trapping && rivalCanSing && p > 0.75;
      if (!waits && (p > 0.62 + shift - press / 2 || bluffs)) {
        // Well behind near the end, the falta is worth the whole partido.
        const falta = p > 0.95 + shift - press / 2 || (at < -0.5 && this.risk >= 0.5 && p > 0.7);
        const call = firstLegal(obs, falta ? A.FALTA_ENVIDO : A.ENVIDO, A.ENVIDO);
        if (call >= 0) return call;
      }
    }
    const truco = firstLegal(obs, A.TRUCO, A.RETRUCO, A.VALE_CUATRO);
    if (truco >= 0) {
      const p = trucoChance(d, seat);
      const waits = trapping && d.rondas < 2 && p > 0.75;
      if (!waits && (p > 0.72 + shift - press || bluffs)) return truco;
    }
    return this.cards.cardFor(obs);
  }

  /** Whether a no quiero alone gives the rival the partido. */
  private refusingLoses(obs: Observation): boolean {
    if (!obs.isLegal(A.NO_QUIERO)) return true;
    const d = this.scratch.copyFrom(obs.d);
    d.apply(A.NO_QUIERO);
    return d.liveScore(1 - obs.seat) >= d.target;
  }
}

export class FalteroBot implements Bot {
  readonly name = "faltero";
  private readonly cards = new SmartBot({ lead1: "low", lead2: "low" });

  act(obs: Observation, _rng: Rng): number {
    if (obs.isLegal(A.FALTA_ENVIDO)) return A.FALTA_ENVIDO;
    const d = obs.d;
    const p = trucoChance(d, obs.seat);
    if (d.phase === ANSWERING && d.answerableChanter() !== obs.seat) {
      if (d.envidoPending !== NOBODY) return obs.myTanto() >= 29 ? A.QUIERO : A.NO_QUIERO;
      return p > 0.5 ? A.QUIERO : A.NO_QUIERO;
    }
    if (p > 0.8) {
      const truco = firstLegal(obs, A.TRUCO, A.RETRUCO, A.VALE_CUATRO);
      if (truco >= 0) return truco;
    }
    return this.cards.cardFor(obs);
  }
}

register("faltero", () => new FalteroBot());
register("caracter", (params) => new CaracterBot(params));

export const CARACTERES: BotSpec[] = [
  { family: "caracter", name: "remador", params: { risk: 1, greed: 0.3, trap: 0.1, bluff: 0.06 } },
  { family: "caracter", name: "codicioso", params: { risk: 0.3, greed: 1, trap: 0, bluff: 0.05 } },
  { family: "caracter", name: "zorro", params: { risk: 0.6, greed: 0.6, trap: 0.7, bluff: 0.15 } },
];
