/**
 * Training on several threads. A `Crew` is a few workers (`crewWorker.ts`), each with its own
 * `Hand`, that measure chances, look for leaks and train. `CrewTrainer` is the `Trainer` with its
 * batch split between them: every update each hand plays its share with the same weights and works
 * out its gradient, and the sum moves the weights here, so it is the same update as one thread's
 * with that batch. The size of the crew decides which cards are dealt, so it is fixed (`HANDS`),
 * not read from the machine: a run gives the same bot anywhere.
 */

import { Worker } from "node:worker_threads";
import type { BotSpec } from "../bots/bot.ts";
import { Net } from "../bots/rl.ts";
import { mix } from "../sim/rng.ts";
import { rankLeaks, seeLeaks, type Leaks, type Seen } from "./leaks.ts";
import {
  partidoChances,
  spread,
  Trainer,
  type Batch,
  type RlOptions,
  type UpdateStats,
} from "./rl.ts";

const HANDS = 4;

type Weights = { w: Float32Array; hidden: number; inputs: number };
type Job =
  | { do: "chances"; spec: BotSpec; manos: number; seed: number; rival?: BotSpec }
  | {
      do: "leaks";
      spec: BotSpec;
      pool: BotSpec[];
      chances: Float64Array[];
      manos: number;
      seed: number;
    }
  | { do: "train"; o: RlOptions; net: Weights }
  | { do: "rivals"; W: Float64Array | null; poolW: Float64Array[]; weights: number[] | null }
  | { do: "snapshot"; net: Weights }
  | { do: "collect"; w: Float32Array; avg: Float32Array; poolWins: Float64Array }
  | { do: "gradient"; mean: number; sd: number };

type Collected = Omit<Batch, "steps" | "adv"> & {
  n: number;
  manos: number;
  results: [number, number][];
};
type Gradient = { g: Float32Array; entropy: number; vloss: number };

const toNet = (n: Weights) => new Net(n.hidden, Float32Array.from(n.w), n.inputs);
const toWeights = (n: Net): Weights => ({ w: n.w, hidden: n.hidden, inputs: n.inputs });

/** One worker's side: its trainer, and the batch waiting for its gradient. */
export class Hand {
  private trainer: Trainer | null = null;
  private batch: Batch | null = null;

  handle(job: Job): unknown {
    switch (job.do) {
      case "chances":
        return partidoChances(job.spec, job.manos, job.seed, job.rival);
      case "leaks":
        return seeLeaks(job.spec, job.pool, job.chances, job);
      case "train":
        this.trainer = new Trainer(job.o, toNet(job.net));
        return null;
    }
    const t = this.trainer;
    if (!t) throw new Error(`${job.do} needs a trainer`);
    switch (job.do) {
      case "rivals":
        t.W = job.W;
        t.poolW = job.poolW;
        t.poolWeights = job.weights;
        return null;
      case "snapshot":
        t.league.push(toNet(job.net));
        return null;
      case "collect": {
        t.net.w.set(job.w);
        t.avg.set(job.avg);
        t.poolWins.set(job.poolWins);
        const manos = t.manos;
        this.batch = t.collect();
        const { steps, mean, sum, squares } = this.batch;
        const done: Collected = {
          n: steps.length,
          mean,
          sum,
          squares,
          manos: t.manos - manos,
          results: t.results,
        };
        return done;
      }
      case "gradient": {
        if (!this.batch) throw new Error("gradient needs a batch");
        const { entropy, vloss } = t.gradient(this.batch, job.mean, job.sd);
        this.batch = null;
        const done: Gradient = { g: t.g, entropy, vloss };
        return done;
      }
    }
  }
}

type Waiting = { resolve: (x: never) => void; reject: (e: unknown) => void };

export class Crew {
  private readonly workers: { worker: Worker; waiting: Waiting[]; failed: unknown }[];

  constructor(size = HANDS) {
    this.workers = Array.from({ length: size }, () => {
      const worker = new Worker(new URL("./crewWorker.ts", import.meta.url));
      const waiting: Waiting[] = [];
      const hand = { worker, waiting, failed: null as unknown };
      // A worker answers in the order it was asked.
      worker.on("message", (answer: unknown) => waiting.shift()!.resolve(answer as never));
      worker.on("error", (e) => {
        hand.failed = e;
        for (const w of waiting.splice(0)) w.reject(e);
      });
      return hand;
    });
  }

  get size(): number {
    return this.workers.length;
  }

  ask<T>(hand: number, job: Job): Promise<T> {
    const { worker, waiting, failed } = this.workers[hand];
    if (failed) return Promise.reject(failed);
    return new Promise<T>((resolve, reject) => {
      waiting.push({ resolve, reject });
      worker.postMessage(job);
    });
  }

  /** The same job for every hand. */
  all<T>(job: Job): Promise<T[]> {
    return Promise.all(this.workers.map((_, i) => this.ask<T>(i, job)));
  }

  /** Each job to the next free hand; answers in the order of `jobs`. */
  async share<T>(jobs: Job[]): Promise<T[]> {
    const out = new Array<T>(jobs.length);
    let next = 0;
    const work = async (hand: number) => {
      while (next < jobs.length) {
        const i = next++;
        out[i] = await this.ask<T>(hand, jobs[i]);
      }
    };
    await Promise.all(this.workers.map((_, i) => work(i)));
    return out;
  }

  /** `partidoChances` of `spec` against each rival (undefined: against itself). */
  chances(
    spec: BotSpec,
    rivals: (BotSpec | undefined)[],
    manos: number,
    seed: number,
  ): Promise<Float64Array[]> {
    return this.share(rivals.map((rival) => ({ do: "chances", spec, manos, seed, rival })));
  }

  /** `findLeaks`, its manos split between the hands. */
  async leaks(
    spec: BotSpec,
    pool: BotSpec[],
    chances: Float64Array[],
    o: { manos: number; seed: number; minSeen?: number },
  ): Promise<Leaks> {
    const manos = Math.ceil(o.manos / this.size);
    const runs = await this.share<Seen>(
      this.workers.map((_, i) => ({
        do: "leaks",
        spec,
        pool,
        chances,
        manos,
        seed: mix(o.seed, i),
      })),
    );
    return rankLeaks(runs, o.minSeen);
  }

  async close(): Promise<void> {
    await Promise.all(this.workers.map((w) => w.worker.terminate()));
  }
}

export class CrewTrainer {
  /** Holds the weights, their averages and the optimizer; it never plays. */
  readonly t: Trainer;
  private readonly crew: Crew;

  private constructor(t: Trainer, crew: Crew) {
    this.t = t;
    this.crew = crew;
  }

  static async start(o: RlOptions, crew: Crew, init?: Net): Promise<CrewTrainer> {
    const t = new Trainer(o, init);
    const batch = Math.ceil(o.batch / crew.size);
    const net = toWeights(t.net);
    await Promise.all(
      Array.from({ length: crew.size }, (_, i) =>
        crew.ask(i, { do: "train", o: { ...o, batch, seed: mix(o.seed, i) }, net }),
      ),
    );
    return new CrewTrainer(t, crew);
  }

  /** The chances of the partido that price the decisions, and the pool's draw weights. */
  async rivals(
    W: Float64Array | null,
    poolW: Float64Array[],
    weights: number[] | null = null,
  ): Promise<void> {
    await this.crew.all({ do: "rivals", W, poolW, weights });
  }

  async update(): Promise<UpdateStats> {
    const { t, crew } = this;
    const { w } = t.net;
    const got = await crew.all<Collected>({
      do: "collect",
      w,
      avg: t.avg,
      poolWins: t.poolWins,
    });
    const n = got.reduce((a, b) => a + b.n, 0);
    const { mean, sd } = spread(
      n,
      got.reduce((a, b) => a + b.sum, 0),
      got.reduce((a, b) => a + b.squares, 0),
    );
    t.results.length = 0;
    for (const b of got) {
      t.manos += b.manos;
      for (const [i, share] of b.results) t.won(i, share);
    }
    const parts = await crew.all<Gradient>({ do: "gradient", mean, sd });
    t.g.fill(0);
    let entropy = 0;
    let vloss = 0;
    for (const part of parts) {
      for (let i = 0; i < w.length; i++) t.g[i] += part.g[i];
      entropy += part.entropy;
      vloss += part.vloss;
    }
    t.step(n);
    return {
      mean: got.reduce((a, b) => a + b.mean, 0) / got.length,
      steps: n,
      entropy: entropy / (n || 1),
      vloss: vloss / (n || 1),
    };
  }

  /** The policy as it plays now joins every hand's league. */
  async snapshot(): Promise<void> {
    this.t.snapshot();
    await this.crew.all({ do: "snapshot", net: toWeights(this.t.played()) });
  }

  spec(name: string): BotSpec {
    return this.t.spec(name);
  }
}
