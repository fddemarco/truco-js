/**
 * Trains the `deep` family (`bots/deep.ts`).
 *
 * 1. `imitate`: the net learns a teacher's policy (an `rl` bot) by cross-entropy, with some of
 *    the moves played at random so it also sees positions the teacher avoids. Every shape
 *    starts from the same strength, so what training adds can be compared.
 * 2. `improve`: whole partidos against the pool. At a share of its decisions every legal move
 *    is played out on the same cards by both bots, and is worth the chance of the partido at
 *    the mano's end against that rival (ADR 0006). The policy moves toward the better moves:
 *    - `learn: "policy"`: up the expected worth over all moves at once, with an entropy bonus
 *      and a KL penalty toward the policy that played the batch (mirror descent), which lets a
 *      batch be used for several passes;
 *    - `learn: "value"`: the outputs regress on each move's worth, and the policy is the best
 *      of them (deep Monte Carlo, as DouZero).
 *
 * Four threads play and work out gradients (`DeepHand`); the weights live in shared memory
 * and move here. The number of threads is fixed, as in `crew.ts`.
 */

import { Worker } from "node:worker_threads";
import { build, type Bot, type BotSpec } from "../bots/bot.ts";
import {
  actionOf,
  CONTEXT,
  DeepBot,
  DeepNet,
  MOVES,
  SLOTS,
  Sparse,
  type ContextStep,
  type Shape,
} from "../bots/deep.ts";
import "../bots/index.ts";
import { Observation, observe } from "../bots/obs.ts";
import { MACROS, RlBot } from "../bots/rl.ts";
import { SmartBot } from "../bots/smart.ts";
import { RANK } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { mix, Rng } from "../sim/rng.ts";

export type DeepOptions = {
  shape: Shape;
  /** Whether the net picks the card, or the smart bot's rule does. */
  cards: boolean;
  learn: "policy" | "value";
  pool: BotSpec[];
  /** Partidos per batch, over all threads. */
  batch: number;
  /** Passes over a batch, and gradient steps per pass. */
  epochs: number;
  minibatches: number;
  entropy: number;
  /** Weight of the KL toward the policy that played the batch. */
  proximal: number;
  /** Weight of the KL toward the weights' moving average. */
  magnet: number;
  /** Share of decisions replayed with every move. */
  replayShare: number;
  /** Share of partidos against itself. */
  selfShare: number;
  /** Rivals are drawn by (1 - my win rate) to this power; 0: evenly. */
  pfsp: number;
  /** Share of partidos from a random score. */
  randomStart: number;
  /** "value": chance of a random move while playing. */
  explore: number;
  seed: number;
};

/** A training stopped half way (`DeepTrainer.state`). */
export type DeepState = Record<"t" | "epoch" | "manos" | "partidos", number> &
  Record<"wins" | "w" | "avg" | "m" | "v", number[]>;

export const DEFAULTS: Omit<DeepOptions, "shape" | "pool"> = {
  cards: true,
  learn: "policy",
  batch: 400,
  epochs: 3,
  minibatches: 4,
  entropy: 0.01,
  proximal: 1,
  magnet: 0,
  replayShare: 0.5,
  selfShare: 0.1,
  pfsp: 1,
  randomStart: 0.3,
  explore: 0.1,
  seed: 1,
};

/** A decision to learn from: its inputs, how many manos came before, and either each move's
 * worth above the policy's mean (`gain`, with the policy that played, `was`) or the policy to
 * imitate (`target`). */
export type Step = {
  x: Sparse;
  mask: Uint8Array;
  seen: number;
  gain?: Float32Array;
  was?: Float32Array;
  target?: Float32Array;
};
export type Episode = { tokens: Float32Array[]; steps: Step[] };

export function copySparse(x: Sparse): Sparse {
  return {
    at: x.at.slice(0, x.n),
    value: x.value.slice(0, x.n),
    n: x.n,
  } as unknown as Sparse;
}

/** A net of `hidden` units that plays exactly like `net`: the new ones read the inputs at random
 * and nothing listens to them yet, so training goes on from there with more room. */
export function widen(net: DeepNet, hidden: number, rng: Rng): DeepNet {
  const { hidden: H, history } = net.shape;
  if (history !== "stats" || hidden < H) throw new Error(`deep: can't widen ${H} to ${hidden}`);
  const out = new DeepNet({ ...net.shape, hidden }).init(rng);
  const inputs = net.at.b1 / H;
  /** Keeps `net`'s block in the corner; `mute`: its new rows say nothing. */
  const copy = (name: string, rows: number, cols: number, wide: number, mute = 0) => {
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++)
        out.w[out.at[name] + i * wide + j] = net.w[net.at[name] + i * cols + j];
    for (let i = rows; i < rows + mute; i++)
      for (let j = 0; j < cols; j++) out.w[out.at[name] + i * wide + j] = 0;
  };
  copy("w1", inputs, H, hidden);
  copy("b1", 1, H, hidden);
  copy("w2", H, H, hidden, hidden - H);
  copy("b2", 1, H, hidden);
  copy("wp", H, MOVES, MOVES, hidden - H);
  copy("bp", 1, MOVES, MOVES);
  return out;
}

export type LossOptions = Pick<DeepOptions, "learn" | "entropy" | "proximal" | "magnet">;
export type LossStats = { steps: number; loss: number; entropy: number; kl: number };

/**
 * Adds an episode's gradient to `g`. `scale` divides the gains (their deviation over the
 * batch); `anchor` is the averaged net for `magnet`.
 */
export function episodeGradient(
  net: DeepNet,
  e: Episode,
  g: Float32Array,
  o: LossOptions,
  scale: number,
  anchor: DeepNet | null,
  out: LossStats,
): void {
  const learned = net.shape.history !== "stats";
  const walk = (n: DeepNet): { tape: ContextStep[]; contexts: Float32Array[] } => {
    const tape: ContextStep[] = [];
    let state = new Float32Array(CONTEXT) as Float32Array;
    const contexts = [state];
    for (const token of e.tokens) {
      const s = n.step(state, token);
      tape.push(s);
      state = s.after;
      contexts.push(DeepNet.readable(n.shape, state, contexts.length));
    }
    return { tape, contexts };
  };
  const { tape, contexts } = learned ? walk(net) : { tape: [], contexts: [] };
  const anchors = learned && anchor && o.magnet ? walk(anchor).contexts : [];
  const dcontexts = contexts.map(() => new Float32Array(CONTEXT));
  const p = new Float32Array(MOVES);
  const q = new Float32Array(MOVES);
  const dl = new Float32Array(MOVES);
  for (const s of e.steps) {
    const context = learned ? contexts[s.seen] : null;
    if (s.gain && anchor && o.magnet && o.learn === "policy")
      anchor.forward(s.x, learned ? anchors[s.seen] : null, s.mask, q);
    net.forward(s.x, context, s.mask, p);
    dl.fill(0);
    out.steps++;
    if (s.target) {
      for (let a = 0; a < MOVES; a++) {
        if (!s.mask[a]) continue;
        dl[a] = p[a] - s.target[a];
        if (s.target[a] > 0) out.loss -= s.target[a] * Math.log(Math.max(p[a], 1e-9));
      }
    } else if (o.learn === "value") {
      // The gains are above the policy's mean; only their differences matter.
      for (let a = 0; a < MOVES; a++) {
        if (!s.mask[a]) continue;
        dl[a] = net.logits[a] - s.gain![a] / scale;
        // Rare huge gains (the partido itself) shouldn't own the step.
        dl[a] = Math.max(-3, Math.min(3, dl[a]));
        out.loss += 0.5 * dl[a] * dl[a];
      }
    } else {
      const gain = s.gain!;
      const was = s.was!;
      let mean = 0;
      let H = 0;
      let kl = 0;
      let pull = 0;
      const log = (v: number) => Math.log(Math.max(v, 1e-6));
      for (let a = 0; a < MOVES; a++) {
        if (!s.mask[a]) continue;
        mean += p[a] * gain[a];
        H -= p[a] * log(p[a]);
        kl += p[a] * (log(p[a]) - log(was[a]));
        if (o.magnet) pull += p[a] * (log(p[a]) - log(q[a]));
      }
      out.loss -= mean / scale;
      out.entropy += H;
      out.kl += kl;
      for (let a = 0; a < MOVES; a++) {
        if (!s.mask[a]) continue;
        const lp = log(p[a]);
        let d = (-(gain[a] - mean) / scale) * p[a];
        d += o.entropy * p[a] * (lp + H);
        d += o.proximal * p[a] * (lp - log(was[a]) - kl);
        if (o.magnet) d += o.magnet * p[a] * (lp - log(q[a]) - pull);
        dl[a] = d;
      }
    }
    net.backward(s.x, context, dl, g, learned ? dcontexts[s.seen] : null);
  }
  if (!learned) return;
  // Back through the manos, last first.
  let carry = new Float32Array(CONTEXT) as Float32Array;
  for (let k = tape.length; k > 0; k--) {
    const by = net.shape.history === "set" ? k + 1 : 1;
    for (let j = 0; j < CONTEXT; j++) carry[j] += dcontexts[k][j] / by;
    carry = net.unstep(tape[k - 1], carry, g);
  }
}

type Shared = SharedArrayBuffer;
export type DeepJob =
  | { do: "start"; o: DeepOptions; w: Shared; avg: Shared; g: Shared; hand: number }
  | { do: "rivals"; W: Float64Array; poolW: Float64Array[] }
  | { do: "imitate"; teacher: BotSpec; partidos: number; noise: number }
  | { do: "collect"; partidos: number; wins: number[] }
  | { do: "gradient"; part: number; parts: number; scale: number; epoch: number };
export type Collected = {
  steps: number;
  sum: number;
  squares: number;
  manos: number;
  results: [number, number][];
};

export const chance = (W: Float64Array, me: number, them: number, mano: boolean) =>
  W[(Math.min(30, me) * 31 + Math.min(30, them)) * 2 + (mano ? 0 : 1)];

/** The teacher's policy over the net's moves: its macros, the card being the one its rule
 * plays. */
export function teacherPolicy(
  bot: RlBot,
  obs: Observation,
  rng: Rng,
  slots: Int8Array,
  rule: SmartBot,
): Float32Array {
  bot.choose(obs, rng);
  const out = new Float32Array(MOVES);
  for (let m = 1; m < MACROS; m++) out[SLOTS + m - 1] = bot.p[m];
  if (bot.p[0] > 0) {
    const rank = RANK[rule.cardFor(obs)];
    let s = 0;
    while (RANK[slots[s]] !== rank) s++;
    out[s] = bot.p[0];
  }
  return out;
}

/** One thread's side. */
export class DeepHand {
  private o!: DeepOptions;
  private net!: DeepNet;
  private avg!: DeepNet;
  private g!: Float32Array;
  private rng = new Rng(1);
  private readonly branchRng = new Rng(1);
  private pool: Bot[] = [];
  private W!: Float64Array;
  private poolW: Float64Array[] = [];
  private me!: DeepBot;
  private twin!: DeepBot;
  private readonly obs = new Observation();
  private readonly branchObs = new Observation();
  private readonly branch = new Duel();
  private readonly rivalView = new Duel();
  private episodes: Episode[] = [];
  private readonly rule = new SmartBot({ lead1: "low", lead2: "low" });

  handle(job: DeepJob): unknown {
    // The trainer moves the weights between jobs.
    this.net?.changed();
    this.avg?.changed();
    switch (job.do) {
      case "start": {
        this.o = job.o;
        this.rng = new Rng(mix(job.o.seed, job.hand));
        this.net = new DeepNet(job.o.shape, new Float32Array(job.w));
        this.avg = new DeepNet(job.o.shape, new Float32Array(job.avg));
        this.g = new Float32Array(job.g);
        this.pool = job.o.pool.map((s) => build(s));
        this.me = new DeepBot(this.net, job.o.cards, true);
        this.twin = new DeepBot(this.net, job.o.cards);
        return null;
      }
      case "rivals":
        this.W = job.W;
        this.poolW = job.poolW;
        return null;
      case "imitate":
        return this.imitate(job.teacher, job.partidos, job.noise);
      case "collect":
        return this.collect(job.partidos, job.wins);
      case "gradient":
        return this.gradient(job.part, job.parts, job.scale, job.epoch);
    }
  }

  private newPartido(): Partido {
    const p = new Partido(30, this.rng.int(2));
    if (this.rng.next() < this.o.randomStart) {
      p.score[0] = this.rng.int(30);
      p.score[1] = this.rng.int(30);
    }
    return p;
  }

  private imitate(spec: BotSpec, partidos: number, noise: number): Collected {
    this.episodes = [];
    const teacher = build({ ...spec, name: undefined }) as RlBot;
    let steps = 0;
    let manos = 0;
    for (let i = 0; i < partidos; i++) {
      const me = i & 1;
      const rival = this.pool[this.rng.int(this.pool.length)];
      rival.reset?.();
      teacher.reset();
      this.me.reset();
      const p = this.newPartido();
      const e: Episode = { tokens: [], steps: [] };
      while (!p.finished) {
        const d = p.deal(this.rng);
        manos++;
        while (!d.finished) {
          const seat = d.toAct;
          const obs = observe(d, seat, this.obs);
          if (seat !== me) {
            d.apply(rival.act(obs, this.rng));
            continue;
          }
          const n = this.me.think(obs);
          const target = teacherPolicy(teacher, obs, this.rng, this.me.slots, this.rule);
          let best = 0;
          for (let a = 1; a < MOVES; a++) if (target[a] > target[best]) best = a;
          if (n > 1) {
            e.steps.push({
              x: copySparse(this.me.x),
              mask: this.me.mask.slice(),
              seen: this.me.recall.seen,
              target,
            });
            if (this.rng.next() < noise) best = this.randomMove(this.me.mask, n);
          }
          d.apply(actionOf(obs, best, this.me.slots));
        }
        p.close();
      }
      e.tokens = this.me.recall.tokens.slice();
      steps += e.steps.length;
      this.episodes.push(e);
    }
    return { steps, sum: 0, squares: 0, manos, results: [] };
  }

  private randomMove(mask: Uint8Array, n: number): number {
    let k = this.rng.int(n);
    for (let a = 0; a < MOVES; a++) if (mask[a] && k-- === 0) return a;
    return 0;
  }

  private sample(p: Float32Array): number {
    let u = this.rng.next();
    let last = 0;
    for (let a = 0; a < MOVES; a++) {
      if (p[a] <= 0) continue;
      last = a;
      u -= p[a];
      if (u <= 0) return a;
    }
    return last;
  }

  private drawPool(wins: number[]): number {
    const k = this.o.pfsp;
    if (!k) return this.rng.int(wins.length);
    let sum = 0;
    for (const w of wins) sum += (1 - w) ** k + 0.02;
    let u = this.rng.next() * sum;
    for (let i = 0; i < wins.length; i++) {
      u -= (1 - wins[i]) ** k + 0.02;
      if (u <= 0) return i;
    }
    return wins.length - 1;
  }

  private collect(partidos: number, wins: number[]): Collected {
    this.episodes = [];
    const out: Collected = { steps: 0, sum: 0, squares: 0, manos: 0, results: [] };
    const { o, me: bot } = this;
    for (let i = 0; i < partidos; i++) {
      const me = i & 1;
      const mine = this.rng.next() < o.selfShare;
      const index = mine ? -1 : this.drawPool(wins);
      const rival: Bot = mine ? this.twin : this.pool[index];
      const W = mine ? this.W : this.poolW[index];
      rival.reset?.();
      bot.reset();
      const p = this.newPartido();
      const e: Episode = { tokens: [], steps: [] };
      while (!p.finished) {
        const d = p.deal(this.rng);
        out.manos++;
        let rivalTurn = false;
        while (!d.finished) {
          const seat = d.toAct;
          const obs = observe(d, seat, this.obs);
          if (seat !== me) {
            this.rivalView.copyFrom(d);
            rivalTurn = true;
            d.apply(rival.act(obs, this.rng));
            continue;
          }
          const n = bot.think(obs);
          let move = bot.best();
          if (n > 1) {
            if (o.learn === "policy") move = this.sample(bot.p);
            else if (this.rng.next() < o.explore) move = this.randomMove(bot.mask, n);
            if (this.rng.next() < o.replayShare) {
              const s: Step = {
                x: copySparse(bot.x),
                mask: bot.mask.slice(),
                seen: bot.recall.seen,
                was: bot.p.slice(),
              };
              const slots = bot.slots.slice();
              s.gain = this.replays(d, me, rival, obs, s, slots, W, rivalTurn);
              for (let a = 0; a < MOVES; a++) {
                if (!s.mask[a]) continue;
                out.sum++;
                out.squares += s.gain[a] * s.gain[a];
              }
              out.steps++;
              e.steps.push(s);
              d.apply(actionOf(obs, move, slots));
              continue;
            }
          }
          d.apply(actionOf(obs, move, bot.slots));
        }
        p.close();
      }
      if (index >= 0) out.results.push([index, p.winner === me ? 1 : 0]);
      e.tokens = bot.recall.tokens.slice();
      this.episodes.push(e);
    }
    return out;
  }

  /** What each legal move is worth above their mean: play it on the real cards, then the mano
   * out, me by my best move and the rival by its own policy, with the same randomness. */
  private replays(
    d: Duel,
    me: number,
    rival: Bot,
    obs: Observation,
    s: Step,
    slots: Int8Array,
    W: Float64Array,
    rivalTurn: boolean,
  ): Float32Array {
    const out = new Float32Array(MOVES);
    const seed = this.rng.u32();
    let mean = 0;
    let n = 0;
    for (let a = 0; a < MOVES; a++) {
      if (!s.mask[a]) continue;
      const e = this.branch.copyFrom(d);
      e.apply(actionOf(obs, a, slots));
      this.branchRng.seed(seed);
      while (!e.finished) {
        const o = observe(e, e.toAct, this.branchObs);
        e.apply(e.toAct === me ? this.me.act(o) : rival.act(o, this.branchRng));
      }
      out[a] = chance(
        W,
        d.scores[me] + e.points[me],
        d.scores[1 - me] + e.points[1 - me],
        d.mano !== me,
      );
      mean += out[a];
      n++;
    }
    mean /= n;
    for (let a = 0; a < MOVES; a++) if (s.mask[a]) out[a] -= mean;
    // The memories last saw a replay: show them the real mano again.
    this.me.recall.see(obs);
    if (rivalTurn) rival.act(observe(this.rivalView, 1 - me, this.branchObs), this.branchRng);
    return out;
  }

  private gradient(part: number, parts: number, scale: number, epoch: number): LossStats {
    this.g.fill(0);
    const out: LossStats = { steps: 0, loss: 0, entropy: 0, kl: 0 };
    for (let i = 0; i < this.episodes.length; i++) {
      // Another split every pass.
      if (mix(i, epoch) % parts !== part) continue;
      episodeGradient(this.net, this.episodes[i], this.g, this.o, scale, this.avg, out);
    }
    this.net.settle(this.g);
    return out;
  }
}

export const HANDS = 4;

export class DeepTrainer {
  readonly o: DeepOptions;
  readonly net: DeepNet;
  readonly avg: DeepNet;
  private readonly workers: Worker[];
  private readonly grads: Float32Array[] = [];
  private readonly m: Float32Array;
  private readonly v: Float32Array;
  private t = 0;
  private epoch = 0;
  manos = 0;
  partidos = 0;
  readonly wins: number[];
  /** Moving average the policy is played with. */
  ema = 0.99;

  /** `script`: the module each thread runs (the team trainer has its own). */
  constructor(
    o: DeepOptions,
    init?: DeepNet,
    script = new URL("./deepWorker.ts", import.meta.url),
  ) {
    this.o = o;
    const fresh = init ?? new DeepNet(o.shape).init(new Rng(o.seed));
    const size = fresh.w.length;
    const share = () => new SharedArrayBuffer(size * 4);
    const w = share();
    const avg = share();
    this.net = new DeepNet(o.shape, new Float32Array(w));
    this.avg = new DeepNet(o.shape, new Float32Array(avg));
    this.net.w.set(fresh.w);
    this.avg.w.set(fresh.w);
    this.m = new Float32Array(size);
    this.v = new Float32Array(size);
    this.wins = o.pool.map(() => 0.5);
    this.workers = Array.from({ length: HANDS }, (_, hand) => {
      const worker = new Worker(script);
      const g = share();
      this.grads.push(new Float32Array(g));
      worker.postMessage({ do: "start", o, w, avg, g, hand } satisfies DeepJob);
      return worker;
    });
  }

  /** Waits for the threads to be ready. */
  async ready(): Promise<this> {
    await Promise.all(this.workers.map((w) => answer(w)));
    return this;
  }

  private all<T>(job: DeepJob): Promise<T[]> {
    return this.each(this.workers.map(() => job));
  }

  /** A job of its own for each thread. */
  protected each<T>(jobs: object[]): Promise<T[]> {
    return Promise.all(
      this.workers.map((w, i) => {
        const got = answer<T>(w);
        w.postMessage(jobs[i]);
        return got;
      }),
    );
  }

  /** The chances of the partido against itself and against each pool bot. */
  async rivals(W: Float64Array, poolW: Float64Array[]): Promise<void> {
    await this.all({ do: "rivals", W, poolW });
  }

  private async pass(scale: number, lr: number): Promise<LossStats> {
    const { minibatches: parts } = this.o;
    const total: LossStats = { steps: 0, loss: 0, entropy: 0, kl: 0 };
    const epoch = this.epoch++;
    for (let part = 0; part < parts; part++) {
      const got = await this.all<LossStats>({ do: "gradient", part, parts, scale, epoch });
      let n = 0;
      for (const s of got) {
        n += s.steps;
        total.steps += s.steps;
        total.loss += s.loss;
        total.entropy += s.entropy;
        total.kl += s.kl;
      }
      if (n) this.step(n, lr);
    }
    total.loss /= total.steps;
    total.entropy /= total.steps;
    total.kl /= total.steps;
    return total;
  }

  private step(n: number, lr: number): void {
    const { m, v, grads } = this;
    const w = this.net.w;
    const avg = this.avg.w;
    const [a, b, c, d] = grads;
    this.t++;
    const mc = 1 - 0.9 ** this.t;
    const vc = 1 - 0.999 ** this.t;
    let norm = 0;
    for (let i = 0; i < w.length; i++) {
      const g = (a[i] + b[i] + c[i] + d[i]) / n;
      a[i] = g;
      norm += g * g;
    }
    const clip = Math.min(1, 1 / (Math.sqrt(norm) + 1e-9));
    // The average forgets faster at the start.
    const e = Math.min(this.ema, (1 + this.t) / (10 + this.t));
    for (let i = 0; i < w.length; i++) {
      const g = a[i] * clip;
      m[i] = 0.9 * m[i] + 0.1 * g;
      v[i] = 0.999 * v[i] + 0.001 * g * g;
      w[i] -= (lr * (m[i] / mc)) / (Math.sqrt(v[i] / vc) + 1e-8);
      avg[i] = e * avg[i] + (1 - e) * w[i];
    }
  }

  /** One batch of imitation; the loss is the cross-entropy on it. */
  async imitate(teacher: BotSpec, partidos: number, noise: number, lr: number): Promise<LossStats> {
    await this.all({ do: "imitate", teacher, partidos: Math.ceil(partidos / HANDS), noise });
    let s = await this.pass(1, lr);
    for (let e = 1; e < this.o.epochs; e++) s = await this.pass(1, lr);
    return s;
  }

  /** One batch of partidos and the passes over it. */
  async update(lr: number): Promise<LossStats & { won: number; scale: number }> {
    const partidos = Math.ceil(this.o.batch / HANDS);
    const got = await this.all<Collected>({ do: "collect", partidos, wins: this.wins });
    this.partidos += partidos * HANDS;
    let n = 0;
    let squares = 0;
    let won = 0;
    let games = 0;
    for (const c of got) {
      n += c.sum;
      squares += c.squares;
      this.manos += c.manos;
      for (const [i, share] of c.results) {
        this.wins[i] = 0.98 * this.wins[i] + 0.02 * share;
        won += share;
        games++;
      }
    }
    const scale = Math.sqrt(squares / n) + 1e-6;
    let s = await this.pass(scale, lr);
    for (let e = 1; e < this.o.epochs; e++) s = await this.pass(scale, lr);
    return { ...s, won: won / games, scale };
  }

  spec(name: string, averaged = true): BotSpec {
    const { hidden, history } = this.o.shape;
    return {
      family: "deep",
      name,
      params: {
        hidden,
        history,
        cards: this.o.cards ? 1 : 0,
        weights: (averaged ? this.avg : this.net).toString(),
      },
    };
  }

  /** What a long run needs to go on after a stop, as JSON. The rivals' chances aren't in it:
   * measure them again. */
  state(): DeepState {
    const { t, epoch, manos, partidos, wins } = this;
    const [w, avg, m, v] = [this.net.w, this.avg.w, this.m, this.v].map((a) => Array.from(a));
    return { t, epoch, manos, partidos, wins, w, avg, m, v };
  }

  /** Goes on from a `state` of a trainer with the same options. */
  restore(s: DeepState): void {
    if (s.w.length !== this.net.w.length || s.wins.length !== this.wins.length)
      throw new Error("the saved training is of another net or pool");
    this.net.w.set(s.w);
    this.avg.w.set(s.avg);
    this.m.set(s.m);
    this.v.set(s.v);
    this.wins.splice(0, this.wins.length, ...s.wins);
    this.t = s.t;
    this.epoch = s.epoch;
    this.manos = s.manos;
    this.partidos = s.partidos;
  }

  async close(): Promise<void> {
    await Promise.all(this.workers.map((w) => w.terminate()));
  }
}

function answer<T>(w: Worker): Promise<T> {
  return new Promise((resolve, reject) => {
    const done = (r: T) => {
      w.off("error", fail);
      resolve(r);
    };
    const fail = (e: unknown) => {
      w.off("message", done);
      reject(e);
    };
    w.once("message", done);
    w.once("error", fail);
  });
}
