/**
 * Search on top of a `deep` net: at each decision it deals the rival's hidden cards `samples`
 * times, weighs each deal by how likely the net itself would have made the rival's moves with
 * those cards, plays every legal move out with the net in both seats, and moves the net's
 * policy toward the moves that came out better: p(a) x exp(eta x gain(a)), one step of mirror
 * descent (update-equivalent search, arXiv 2304.13138) and not the best move outright, since
 * the rival is only assumed to play like the net. `eta` 0 is the net alone. A move is worth the
 * chance of the partido at the mano's end (`chances`, between equals).
 */

import { isPlay } from "../sim/actions.ts";
import { DECK_SIZE, RANK } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Rng } from "../sim/rng.ts";
import { register, type Bot, type Params } from "./bot.ts";
import { actionOf, DeepBot, DeepNet, MOVES, shapeOf, SLOTS } from "./deep.ts";
import { Observation, observe } from "./obs.ts";

/** A smooth stand-in for the chance of the partido between equals: each side's points left,
 * a point weighing more near the end. */
export function evenChance(mine: number, theirs: number, target: number): number {
  if (mine >= target) return 1;
  if (theirs >= target) return 0;
  const lead = Math.sqrt(target - theirs) - Math.sqrt(target - mine);
  return 1 / (1 + Math.exp(-1.15 * lead));
}

/** Two cards of the same rank are one move to the net. */
const sameMove = (a: number, b: number) =>
  a === b || (isPlay(a) && isPlay(b) && RANK[a] === RANK[b]);

export class DeepSearchBot implements Bot {
  readonly name = "deepsearch";
  private readonly me: DeepBot;
  private readonly rival: DeepBot;
  private readonly samples: number;
  private readonly eta: number;
  private readonly cardsOnly: boolean;
  private readonly world = new Duel();
  private readonly sim = new Duel();
  private readonly replay = new Duel();
  private readonly obs = new Observation();
  private readonly deck = new Int8Array(DECK_SIZE);
  private readonly rng = new Rng(0);

  constructor(params: Params) {
    const net = DeepNet.parse(shapeOf(params), String(params.weights));
    const cards = Number(params.cards ?? 1) === 1;
    this.me = new DeepBot(net, cards);
    this.rival = new DeepBot(net, cards);
    this.samples = Number(params.samples ?? 32);
    this.eta = Number(params.eta ?? 10);
    this.cardsOnly = Number(params.search_cards ?? 0) === 1;
  }

  reset(): void {
    this.me.reset();
  }

  act(obs: Observation, rng: Rng): number {
    const moves = this.me.think(obs);
    const best = this.me.best();
    const slots = this.me.slots.slice();
    if (moves === 1 || this.eta === 0 || (this.cardsOnly && best >= SLOTS))
      return actionOf(obs, best, slots);
    const p = this.me.p.slice();
    const mask = this.me.mask.slice();
    const worth = new Float64Array(MOVES);
    const seed = rng.u32();
    this.rng.seed(seed);
    let total = 0;
    for (let s = 0; s < this.samples; s++) {
      if (!this.deal(obs)) continue;
      const w = this.likelihood(obs.rival);
      total += w;
      for (let a = 0; a < MOVES; a++) {
        // A move the net all but rules out isn't worth the time.
        if (!mask[a] || p[a] < 0.005 || (this.cardsOnly && a >= SLOTS)) continue;
        const d = this.sim.copyFrom(this.world);
        d.apply(actionOf(obs, a, slots));
        while (!d.finished) {
          const seat = d.toAct;
          d.apply((seat === obs.seat ? this.me : this.rival).act(observe(d, seat, this.obs)));
        }
        worth[a] +=
          w *
          evenChance(
            d.scores[obs.seat] + d.points[obs.seat],
            d.scores[obs.rival] + d.points[obs.rival],
            d.target,
          );
      }
    }
    // The memory last saw a rollout: show it the real mano again.
    this.me.recall.see(obs);
    let pick = best;
    let top = -Infinity;
    for (let a = 0; a < MOVES; a++) {
      if (!mask[a] || p[a] < 0.005 || (this.cardsOnly && a >= SLOTS)) continue;
      const v = Math.log(p[a]) + (this.eta * worth[a]) / (total || 1);
      if (v > top) {
        top = v;
        pick = a;
      }
    }
    return actionOf(obs, pick, slots);
  }

  /** Fills `world` with the observation and a deal that fits what the rival said (11.4-11.6). */
  private deal(obs: Observation): boolean {
    const d = obs.d;
    const r = obs.rival;
    const world = this.world.copyFrom(d);
    let n = 0;
    for (let c = 0; c < DECK_SIZE; c++) if (!d.dealt.includes(c)) this.deck[n++] = c;
    for (let tries = 0; tries < 1000; tries++) {
      let k = 0;
      for (let i = r * 3; i < r * 3 + 3; i++) {
        if (d.dealt[i] >= 0) continue;
        const j = k + this.rng.int(n - k);
        const c = this.deck[j];
        this.deck[j] = this.deck[k];
        this.deck[k++] = c;
        world.dealt[i] = c;
        world.hand[i] = c;
      }
      if (!d.envidoDone || !d.envidoAccepted) return true;
      const tanto = world.tantoOf(r);
      if (d.said[r] >= 0 ? tanto === d.said[r] : tanto <= world.tantoOf(obs.seat)) return true;
    }
    return false;
  }

  /** How likely the net would have made the rival's moves with the cards in `world`. */
  private likelihood(r: number): number {
    const w = this.world;
    const d = this.replay.deal(w.dealt, w.mano, w.scores[0], w.scores[1], w.target);
    d.falta = w.falta;
    d.noEnvido = w.noEnvido;
    let weight = 1;
    this.rival.reset();
    for (let i = 0; i < w.logLen; i++) {
      const action = w.log[i] & 63;
      if (w.log[i] >> 6 === r && d.toAct === r) {
        const o = observe(d, r, this.obs);
        if (this.rival.think(o) > 1) {
          let q = 0;
          for (let a = 0; a < MOVES; a++)
            if (this.rival.mask[a] && sameMove(actionOf(o, a, this.rival.slots), action))
              q = this.rival.p[a];
          weight *= Math.max(q, 0.05);
        }
      }
      d.apply(action);
    }
    return weight;
  }
}

register("deepsearch", (params) => new DeepSearchBot(params));
