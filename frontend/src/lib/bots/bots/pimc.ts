/**
 * Sampling search (perfect information Monte Carlo): deal the rival's hidden cards at random
 * from the cards not seen, keeping only deals that fit what the rival said in the envido
 * (11.4-11.6), play the mano out after each legal move with a fast bot on both sides, and
 * pick the move with the best mean result. A deal is weighted by how well it explains the
 * rival's moves so far: replayed from the start, each rival move the rollout bot would not
 * have made with those cards multiplies its weight by `surprise`. Every move is tried on the same deals, so they are
 * compared on equal footing. `samples` trades strength for time.
 */

import * as A from "../sim/actions.ts";
import { DECK_SIZE } from "../sim/cards.ts";
import { ANSWERING, Duel } from "../sim/duel.ts";
import { Rng, mix } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import { Observation, observe } from "./obs.ts";

export const ROLLOUT: BotSpec = {
  family: "odds",
  params: {
    envido_sing: 0.329,
    envido_accept: 0.682,
    envido_raise: 0.958,
    falta: 0.93,
    envido_bluff: 0.425,
    truco_sing: 0.713,
    truco_accept: 0.306,
    truco_raise: 0.642,
    bluff: 0.284,
    lead1: "low",
    lead2: "low",
  },
};

export class PimcBot implements Bot {
  readonly name = "pimc";
  private readonly samples: number;
  private readonly rollout: Bot;
  private readonly world = new Duel();
  private readonly sim = new Duel();
  private readonly obs = new Observation();
  private readonly rng = new Rng(0);
  private readonly unseen = new Int8Array(DECK_SIZE);
  private readonly known = new Uint8Array(DECK_SIZE);
  private readonly totals = new Float64Array(A.MAX_LEGAL);
  private readonly maxTries: number;
  private readonly surprise: number;
  /** Which decisions to search: "all"; "cards": where the rollout bot would play a card, over
   * every legal move; "cards_only": the same, over the cards only; "cantos": the rest;
   * "answers": only answers to a canto; "sings": where the rollout bot would sing. */
  private readonly search: string;
  private readonly noRaise: boolean;
  private readonly replay = new Duel();
  private readonly replayRng = new Rng(0);

  constructor(params: Params = {}) {
    this.samples = Number(params.samples ?? 32);
    this.maxTries = Number(params.max_tries ?? 1000);
    this.surprise = Number(params.surprise ?? 0.2);
    this.search = String(params.search ?? "all");
    this.noRaise = Boolean(params.no_raise ?? 0);
    this.rollout = build((params.rollout as unknown as BotSpec) ?? ROLLOUT);
  }

  act(obs: Observation, rng: Rng): number {
    if (obs.nLegal === 1) return obs.legal[0];
    if (this.search !== "all") {
      const choice = this.rollout.act(obs, rng);
      const isCard = A.isPlay(choice);
      const answering = obs.d.phase === ANSWERING;
      const searched =
        this.search === "answers"
          ? answering
          : this.search === "sings"
            ? !answering && !isCard
            : (this.search !== "cantos") === isCard;
      if (!searched) return choice;
    }
    const onlyCards = this.search === "cards_only";
    // `no_raise`: answering, choose only between quiero and no quiero.
    const skip = (a: number) =>
      (onlyCards && !A.isPlay(a)) ||
      (this.noRaise && obs.d.phase === ANSWERING && a !== A.QUIERO && a !== A.NO_QUIERO);
    const totals = this.totals;
    totals.fill(0);
    const base = rng.u32();
    for (let s = 0; s < this.samples; s++) {
      if (!this.determinize(obs, rng)) continue;
      const w = this.surprise < 1 ? this.likelihood(obs.rival, base, s) : 1;
      for (let a = 0; a < obs.nLegal; a++) {
        if (skip(obs.legal[a])) continue;
        const sim = this.sim.copyFrom(this.world);
        sim.apply(obs.legal[a]);
        this.rng.seed(mix(base, s)); // the same rollout randomness for every move
        totals[a] += w * this.playOut(sim, obs.seat);
      }
    }
    let best = -1;
    for (let a = 0; a < obs.nLegal; a++) {
      if (skip(obs.legal[a])) continue;
      if (best < 0 || totals[a] > totals[best]) best = a;
    }
    return obs.legal[best];
  }

  /** Fills `world` with the observation and a sample of the rival's hidden cards. */
  private determinize(obs: Observation, rng: Rng): boolean {
    const d = obs.d;
    const r = obs.rival;
    let nUnseen = 0;
    const known = this.known.fill(0);
    for (let i = 0; i < 6; i++) if (d.dealt[i] >= 0) known[d.dealt[i]] = 1;
    for (let c = 0; c < DECK_SIZE; c++) if (!known[c]) this.unseen[nUnseen++] = c;
    const world = this.world.copyFrom(d);
    for (let tries = 0; tries < this.maxTries; tries++) {
      // A partial shuffle draws the hidden cards.
      let k = 0;
      for (let i = r * 3; i < r * 3 + 3; i++) {
        if (d.dealt[i] >= 0) continue;
        const j = k + rng.int(nUnseen - k);
        const t = this.unseen[k];
        this.unseen[k] = this.unseen[j];
        this.unseen[j] = t;
        world.dealt[i] = this.unseen[k];
        world.hand[i] = this.unseen[k];
        k++;
      }
      if (this.fits(world, r)) return true;
    }
    return false;
  }

  /** How well the sampled cards explain the rival's moves: replays the mano from the deal. */
  private likelihood(r: number, base: number, s: number): number {
    const w = this.world;
    const d = this.replay.deal(w.dealt, w.mano, w.scores[0], w.scores[1], w.target);
    d.falta = w.falta;
    d.noEnvido = w.noEnvido;
    this.replayRng.seed(mix(base, s, 7));
    let weight = 1;
    for (let i = 0; i < w.logLen; i++) {
      const entry = w.log[i];
      const action = entry & 63;
      if (entry >> 6 === r && d.toAct === r) {
        const expected = this.rollout.act(observe(d, r, this.obs), this.replayRng);
        if (expected !== action) weight *= this.surprise;
      }
      d.apply(action);
    }
    return weight;
  }

  /** The sample agrees with what the rival said of their tanto (11.5). */
  private fits(world: Duel, r: number): boolean {
    if (!world.envidoDone || !world.envidoAccepted) return true;
    const t = world.tantoOf(r);
    if (world.said[r] >= 0) return t === world.said[r];
    // Silent: the rival was the pie and said "son buenas", so their tanto doesn't beat the mano's.
    return t <= world.tantoOf(1 - r);
  }

  /** Plays the mano out with the rollout bot; my points minus the rival's, each capped at
   * what was left to win the partido. */
  private playOut(sim: Duel, me: number): number {
    while (!sim.finished) {
      const seat = sim.toAct;
      sim.apply(this.rollout.act(observe(sim, seat, this.obs), this.rng));
    }
    const mine = Math.min(sim.points[me], sim.target - sim.scores[me]);
    const theirs = Math.min(sim.points[1 - me], sim.target - sim.scores[1 - me]);
    return mine - theirs;
  }
}

register("pimc", (params) => new PimcBot(params));
