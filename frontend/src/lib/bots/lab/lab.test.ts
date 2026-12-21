// @vitest-environment node
import { describe, expect, it } from "vitest";
import { build, Observation, observe, PRESETS } from "../bots/index.ts";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { mix, Rng } from "../sim/rng.ts";
import { resolve } from "./catalog.ts";
import { truco, Table } from "./play.ts";
import { clear, diff, estimate } from "@juegos/lab/stats";
import { creditManos, narrow, partidoChances, Trainer, widen } from "./rl.ts";
import { situationKey, Visits } from "./situations.ts";
import { findLeaks, formatLeaks } from "./leaks.ts";
import { Crew, CrewTrainer, Hand } from "./crew.ts";
import { cycle } from "./improve.ts";
import { generation } from "./es.ts";
import type { Pool } from "@juegos/lab/pool";
import { Net as RlNet } from "../bots/rl.ts";
import { checkGame } from "@juegos/lab/conformance";
import { runTask as run, unit, type Task } from "@juegos/lab/runner";

const runTask = (t: Task) => run(truco, t);

const task = (over: Partial<Task>): Task => ({
  metric: "partido",
  seed: 1,
  from: 0,
  to: 200,
  target: 30,
  me: PRESETS[0],
  opp: PRESETS[3],
  ...over,
});

describe("observation", () => {
  it("hides the rival's unplayed cards and shows the played ones", () => {
    const d = new Duel().deal(
      [c(1, "espada"), c(4, "oro"), c(5, "oro"), c(3, "copa"), c(6, "copa"), c(4, "copa")],
      0,
      0,
      0,
    );
    d.apply(c(5, "oro"));
    d.apply(c(4, "copa"));
    const obs = observe(d, 0, new Observation());
    expect([...obs.d.dealt.slice(3)]).toEqual([c(4, "copa"), -1, -1]);
    expect([...obs.d.hand.slice(3)]).toEqual([-1, -1, -1]);
    expect(obs.myTanto()).toBe(29);
    expect(obs.isLegal(c(1, "espada"))).toBe(true);
    expect(obs.isLegal(A.ENVIDO)).toBe(false); // the first ronda is over (11.2)
  });
});

describe("duplicate units", () => {
  it("keep the lab's contract", () => {
    checkGame(truco, PRESETS[0], PRESETS[3], { target: 30, units: 20 });
  });

  it("are reproducible from the seed", () => {
    expect(runTask(task({})).values).toEqual(runTask(task({})).values);
  });

  it("pair two copies of a bot exactly: their difference is 0 on every unit", () => {
    const a = runTask(task({ metric: "mano" })).values;
    const b = runTask(task({ metric: "mano", me: { ...PRESETS[0], name: "copy" } })).values;
    expect(estimate(diff(a, b))).toEqual({ mean: 0, ci: 0, n: 200 });
  });

  it("a bot against itself scores even on average (the deal's luck cancels)", () => {
    const { values } = runTask(task({ me: PRESETS[1], opp: PRESETS[1], to: 2000 }));
    expect(clear(estimate(values))).toBe(false);
  });

  it("partido values are wins minus one", () => {
    const v = unit(
      truco,
      new Table(30),
      "partido",
      1,
      0,
      build(PRESETS[0]),
      build({ family: "random" }),
    );
    expect([-1, 0, 1]).toContain(v);
  });
});

describe("bots", () => {
  it("every preset only plays legal moves through whole partidos", () => {
    for (const spec of PRESETS) {
      expect(() => runTask(task({ me: spec, opp: { family: "random" }, to: 50 }))).not.toThrow();
    }
  });

  it("threshold sings envido from its threshold", () => {
    const bot = build({ family: "threshold", params: { envido_sing_threshold: 29 } });
    const d = new Duel().deal(
      [c(7, "oro"), c(2, "oro"), c(4, "basto"), c(3, "copa"), c(6, "copa"), c(4, "copa")],
      0,
      0,
      0,
    );
    expect(bot.act(observe(d, 0, new Observation()), new Rng(1))).toBe(A.ENVIDO);
  });
});

describe("catalog", () => {
  it("reads baselines, inline JSON and family:key=value specs", () => {
    expect(resolve("prolijo")).toBe(PRESETS[0]);
    expect(resolve('{"family":"random"}')).toEqual({ family: "random" });
    expect(resolve("threshold:bluff=0.3,card_order=random").params).toEqual({
      bluff: 0.3,
      card_order: "random",
    });
  });
});

describe("rl", () => {
  it("give partido chances that are symmetric and certain at the target", () => {
    const W = partidoChances({ family: "odds" }, 2000, 1);
    const at = (a: number, b: number, m: number) => W[(a * 31 + b) * 2 + m];
    expect(at(30, 10, 0)).toBe(1);
    expect(at(10, 30, 1)).toBe(0);
    expect(at(20, 5, 0) + at(5, 20, 1)).toBeCloseTo(1, 6);
    expect(at(25, 0, 0)).toBeGreaterThan(at(0, 25, 0));
  });

  it("train without errors and keep the policy legal", () => {
    const t = new Trainer({
      hidden: 8,
      batch: 50,
      updates: 1,
      lr: 0.003,
      entropy: 0.01,
      seed: 1,
      pool: [{ family: "random" }],
      selfShare: 0.5,
      leagueShare: 0,
    });
    const s = t.update();
    expect(s.steps).toBeGreaterThan(0);
    expect(t.net.w.every(Number.isFinite)).toBe(true);
  });
});

describe("rl on partidos", () => {
  it("widen a net without changing what it plays", () => {
    const net = new RlNet(4, undefined, 3);
    for (let i = 0; i < net.w.length; i++) net.w[i] = Math.cos(i);
    const wide = widen(net, 5);
    const p = new Float32Array(8);
    const q = new Float32Array(8);
    const mask = new Uint8Array([1, 1, 0, 0, 1, 0, 0, 1]);
    const v1 = net.forward(Float32Array.of(0.1, 0.2, 0.3), mask, p);
    const v2 = wide.forward(Float32Array.of(0.1, 0.2, 0.3, 0.9, 0.9), mask, q);
    expect(v2).toBeCloseTo(v1, 5);
    expect([...q]).toEqual([...p]);
  });

  it("train on whole partidos with memory", () => {
    const t = new Trainer({
      hidden: 8,
      batch: 4,
      updates: 1,
      lr: 0.003,
      entropy: 0.01,
      seed: 1,
      pool: [{ family: "random" }],
      selfShare: 0.5,
      leagueShare: 0,
      partidos: true,
      memory: true,
    });
    expect(t.update().steps).toBeGreaterThan(0);
    expect(t.net.w.every(Number.isFinite)).toBe(true);
  });

  it("credit each mano's decisions with its own change in the chance of the partido", () => {
    // Three manos of 2, 0 and 1 decisions; my chance goes 0.5, 0.7, 0.4, then I win.
    const credited = (lambda: number) => {
      const steps = [{ ret: 1 }, { ret: 1 }, { ret: 1 }];
      creditManos(steps, [0, 2, 2], [0.5, 0.7, 0.4], [0.7, 0.4, 1], lambda);
      return steps.map((s) => s.ret);
    };
    const [a, b, c] = credited(0);
    expect(a).toBeCloseTo(0.4); // where the first mano left me: 2 x 0.7 - 1
    expect(b).toBeCloseTo(0.4);
    expect(c).toBeCloseTo(1); // the last mano won the partido
    for (const x of credited(1)) expect(x).toBeCloseTo(1); // the result, as without credit
    // Half of the later manos' changes: 0.4 + 0.5 x (-0.6 + 0.5 x 1.2).
    expect(credited(0.5)[0]).toBeCloseTo(0.4);
    expect(credited(0.9)[0]).toBeCloseTo(0.4 + 0.9 * (-0.6 + 0.9 * 1.2));
  });

  it("train on whole partidos with per-mano credit, which needs the partido chances", () => {
    const t = new Trainer({
      hidden: 8,
      batch: 4,
      updates: 1,
      lr: 0.003,
      entropy: 0.01,
      seed: 1,
      pool: [{ family: "random" }],
      selfShare: 0.5,
      leagueShare: 0,
      partidos: true,
      credit: 0.5,
    });
    expect(() => t.update()).toThrow(/chances/);
    t.W = partidoChances({ family: "random" }, 500, 1);
    expect(t.update().steps).toBeGreaterThan(0);
    expect(t.net.w.every(Number.isFinite)).toBe(true);
  });

  it("train on random situations: sessions of manos at random scores against one rival", () => {
    const o = {
      hidden: 8,
      batch: 6,
      updates: 1,
      lr: 0.003,
      entropy: 0.01,
      seed: 1,
      pool: [{ family: "derecho", params: { warm: 4 } }],
      selfShare: 0.3,
      leagueShare: 0,
      memory: true,
      situations: 5,
    };
    expect(() => new Trainer(o).update()).toThrow(/credit/);
    const t = new Trainer({ ...o, credit: 0.5 });
    t.W = partidoChances({ family: "random" }, 500, 1);
    expect(t.update().steps).toBeGreaterThan(0);
    expect(t.manos).toBe(30);
    expect(t.net.w.every(Number.isFinite)).toBe(true);
  });

  it("start manos at a random point, marked by an input the saved net drops", () => {
    const t = new Trainer({
      hidden: 8,
      batch: 6,
      updates: 1,
      lr: 0.003,
      entropy: 0.01,
      seed: 1,
      pool: [{ family: "derecho", params: { warm: 4 } }],
      selfShare: 0.3,
      leagueShare: 0,
      memory: true,
      recent: true,
      partidos: true,
      credit: 0.5,
      scramble: 0.5,
    });
    t.W = partidoChances({ family: "random" }, 500, 1);
    const { steps } = t.update();
    expect(t.visits.total).toBe(steps); // every decision trained on is counted, no random move is
    expect(t.net.inputs).toBe(49);
    expect(t.played().inputs).toBe(48);
    const x = new Float32Array(49).fill(0.3);
    x[48] = 0;
    const mask = new Uint8Array(8).fill(1);
    const wide = new Float32Array(8);
    const narrowed = new Float32Array(8);
    t.net.forward(x, mask, wide);
    narrow(t.net, 48).forward(x.subarray(0, 48), mask, narrowed);
    expect([...narrowed]).toEqual([...wide]);
  });

  it("replay decisions with every legal move, and learn the one worth more", () => {
    const o = {
      hidden: 16,
      batch: 100,
      updates: 1,
      lr: 0.01,
      entropy: 0.01,
      seed: 1,
      pool: [{ family: "maniac" }],
      selfShare: 0,
      leagueShare: 0,
      memory: true,
      partidos: true,
      credit: 0.5,
    };
    expect(() => new Trainer({ ...o, partidos: false, replay: 4 })).toThrow(/replay/);
    // From a random policy, forty short updates win clearly more against a bot that sings on
    // anything: about 30% of the partidos first, over 45% by the end.
    const t = new Trainer({ ...o, replay: 4 });
    t.W = partidoChances(resolve("odds2-pool-1"), 5000, 1);
    const won = (updates: number) => {
      let sum = 0;
      for (let i = 0; i < updates; i++) sum += t.update().mean;
      return 0.5 + sum / updates / 2;
    };
    const early = won(5);
    won(30);
    expect(won(5)).toBeGreaterThan(early + 0.08);
    expect(t.net.w.every(Number.isFinite)).toBe(true);
  });

  it("hash a situation from one seat only, and prefer to start in the rare ones", () => {
    const rng = new Rng(3);
    const d = new Partido(30, 0).deal(rng);
    const me = d.toAct;
    const key = situationKey(d, me, 25);
    expect(situationKey(d, me, 26)).toBe(key); // the same thing to decide on
    expect(situationKey(d, me, 33)).not.toBe(key);
    const hidden = d.hand[(1 - me) * 3];
    d.hand[(1 - me) * 3] = -1; // the rival's hidden cards don't show
    expect(situationKey(d, me, 25)).toBe(key);
    d.hand[(1 - me) * 3] = hidden;

    const v = new Visits();
    expect(v.startChance(1)).toBe(1);
    for (let i = 0; i < 98; i++) v.add(1);
    v.add(2);
    v.add(3);
    expect(v.startChance(2)).toBe(1);
    expect(v.startChance(1)).toBeCloseTo(Math.sqrt(100 / 3 / 98));
    expect([v.distinct, v.holding(0.5), v.holding(1)]).toEqual([3, 1, 3]);
  });

  it("play the start metric from the same random score for both seats", () => {
    const t = new Table(30);
    const bot = build({ family: "random" });
    // A bot against itself from a random score, duplicated: the luck of the start cancels.
    let sum = 0;
    for (let u = 0; u < 200; u++) sum += unit(truco, t, "start", 1, u, bot, bot);
    expect(Math.abs(sum / 200)).toBeLessThan(0.2);
  });
});

describe("evolution strategies and prioritized opponents", () => {
  it("move the weights by a step and keep them finite", async () => {
    const center = new RlNet(4, undefined, 34);
    for (let i = 0; i < center.w.length; i++) center.w[i] = Math.sin(i) * 0.1;
    const fake = {
      game: truco,
      size: 1,
      run: async (tasks: Task[]) => tasks.map(runTask),
    } as unknown as Pool;
    const o = { pairs: 2, sigma: 0.05, lr: 0.01, units: 4, pool: [{ family: "random" }], seed: 1 };
    const r = await generation(center, o, 1, fake);
    expect(r.net.w.every(Number.isFinite)).toBe(true);
    expect(r.net.w.some((v, i) => v !== center.w[i])).toBe(true);
    expect(r.mean).toBeGreaterThanOrEqual(-1);
  });

  it("draw the pool bots it loses to more often", () => {
    const t = new Trainer({
      hidden: 4,
      batch: 2,
      updates: 1,
      lr: 0.003,
      entropy: 0.01,
      seed: 1,
      pool: [{ family: "random" }, { family: "pasivo" }],
      selfShare: 0,
      leagueShare: 0,
      partidos: true,
      pfsp: 2,
    });
    t.poolWins[0] = 0.2;
    t.poolWins[1] = 0.99;
    let hard = 0;
    for (let i = 0; i < 1000; i++)
      if ((t as unknown as { drawPool(): number }).drawPool() === 0) hard++;
    expect(hard).toBeGreaterThan(950);
  });
});

describe("the improvement loop", () => {
  const W = partidoChances(resolve("odds2-pool-1"), 20_000, 1);

  it("measures the chances of the partido as played, for a bot that remembers its rival", () => {
    // The champion remembers its rival. Measured with one instance in both seats it folded
    // everything and 24-28 read 5%; played partidos give 14%.
    const chances = partidoChances(resolve("champion"), 10_000, 1);
    const i = (24 * 31 + 28) * 2;
    expect((chances[i] + chances[i + 1]) / 2).toBeGreaterThan(0.1);
  });

  it("measures them against a rival: a stronger bot has more than half from level", () => {
    const chances = partidoChances(resolve("odds2-pool-1"), 10_000, 1, { family: "random" });
    const level = (10 * 31 + 10) * 2;
    expect(chances[level]).toBeGreaterThan(0.8);
    expect(chances[level + 1]).toBeGreaterThan(0.8);
  });

  it("finds that a bot which folds everything loses by refusing, not by its cards", () => {
    const r = findLeaks({ family: "pasivo" }, [resolve("mentiroso")], [W], {
      manos: 3000,
      seed: 1,
    });
    expect(r.loss).toBeGreaterThan(0);
    expect(r.leaks[0].better).not.toBe("no quiero");
    expect(r.leaks[0].n * r.leaks[0].loss).toBeGreaterThan(r.leaks[1].n * r.leaks[1].loss);
    expect(formatLeaks(r, "pasivo", 1).split("\n")).toHaveLength(5);
  });

  it("runs a cycle and promotes only a candidate that is better and no easier to exploit", async () => {
    const pool = {
      run: (tasks: Task[]) => Promise.resolve(tasks.map((t) => run(truco, t))),
      size: 1,
      game: truco,
    } as unknown as Pool;
    const o = {
      pool: [resolve("maniac"), resolve("derecho")],
      slow: ["derecho"],
      exploiters: [resolve("faltero")],
      updates: 2,
      batch: 10,
      leakManos: 1000,
      chanceManos: 2000,
      ladder: [20],
      exploiterPairs: 20,
      focus: 5,
      seed: 1,
    };
    const crew = new Crew(2);
    try {
      const r = await cycle(resolve("champion"), o, "candidate", pool, crew);
      expect(r.candidate.params?.clutch).toBe(1); // the champion's own switch stays on
      expect(r.report.rows.map((x) => x.opp)).toEqual(["maniac"]); // no exploiter hides in the gain
      const { mean, ci } = r.report.overall.diff!;
      expect(r.exploited === null).toBe(mean - ci <= 0);
      if (r.promote)
        expect(r.exploited!.candidate).toBeLessThan(r.exploited!.champion + r.exploited!.margin);
      else expect(r.why).toMatch(/not better|easier to exploit/);
    } finally {
      await crew.close();
    }
  });

  it("rejects a better candidate that a saved exploiter beats more than the champion", async () => {
    // Every unit against the pool goes the candidate's way, and every one against the exploiter
    // the champion's.
    const pool = {
      run: (tasks: Task[]) =>
        Promise.resolve(
          tasks.map((t) => {
            const r = run(truco, t);
            const good = (t.opp.name === "maniac") === (t.me.name === "candidate");
            return { ...r, values: r.values.map((_, i) => (good ? 1 : i % 2 ? 0 : -1)) };
          }),
        ),
      size: 1,
      game: truco,
    } as unknown as Pool;
    const crew = new Crew(1);
    try {
      const o = {
        pool: [resolve("maniac")],
        slow: [],
        exploiters: [resolve("faltero")],
        updates: 1,
        batch: 4,
        leakManos: 200,
        chanceManos: 500,
        ladder: [20],
        exploiterPairs: 20,
        focus: 5,
        seed: 1,
      };
      const r = await cycle(resolve("champion"), o, "candidate", pool, crew);
      expect(r.exploited!.candidate).toBeGreaterThan(r.exploited!.champion);
      expect(r.promote).toBe(false);
      expect(r.why).toMatch(/easier to exploit/);
    } finally {
      await crew.close();
    }
  });
});

describe("training on several threads", () => {
  const champion = resolve("champion");
  const W = partidoChances(resolve("odds2-pool-1"), 5_000, 1);
  const o = {
    hidden: 32,
    batch: 8,
    updates: 1,
    lr: 0.005,
    entropy: 0.01,
    seed: 1,
    pool: [resolve("maniac"), resolve("sheriff")],
    selfShare: 0.1,
    leagueShare: 0.2,
    partidos: true,
    memory: true,
    pfsp: 3,
    ema: 0.98,
    magnet: 0.5,
    credit: 0.5,
    replay: 4,
  };
  const init = () => RlNet.parse(32, String(champion.params?.weights));
  /** A crew without threads: the same jobs, answered here. */
  function local(size: number): Crew {
    const hands = Array.from({ length: size }, () => new Hand());
    const ask = (i: number, job: Parameters<Hand["handle"]>[0]) =>
      Promise.resolve(structuredClone(hands[i].handle(structuredClone(job))));
    return {
      size,
      ask,
      all: (job: Parameters<Hand["handle"]>[0]) => Promise.all(hands.map((_, i) => ask(i, job))),
    } as unknown as Crew;
  }

  it("moves the weights exactly as one thread does with the same batch", async () => {
    const crew = await CrewTrainer.start(o, local(1), init());
    await crew.rivals(W, []);
    const alone = new Trainer({ ...o, seed: mix(o.seed, 0) }, init());
    alone.W = W;
    for (let i = 0; i < 3; i++) {
      if (i === 1) {
        alone.snapshot();
        await crew.snapshot();
      }
      expect(await crew.update()).toEqual(alone.update());
    }
    expect(crew.spec("a").params).toEqual(alone.spec("a").params);
    expect(crew.t.manos).toBe(alone.manos);
    expect([...crew.t.poolWins]).toEqual([...alone.poolWins]);
  });

  it("splits the batch between threads, and gives the same bot every time", async () => {
    const train = async (crew: Crew) => {
      const t = await CrewTrainer.start(o, crew, init());
      await t.rivals(W, []);
      const { steps } = await t.update();
      expect(steps).toBeGreaterThan(0);
      return t.spec("a").params?.weights;
    };
    const crew = new Crew(2);
    try {
      expect(await train(crew)).toBe(await train(local(2)));
      const [a, b] = await crew.chances(champion, [undefined, resolve("maniac")], 2_000, 1);
      expect(a).toEqual(partidoChances(champion, 2_000, 1));
      expect(b).toEqual(partidoChances(champion, 2_000, 1, resolve("maniac")));
      const pool = [resolve("maniac")];
      const leaks = await crew.leaks(champion, pool, [b], { manos: 2_000, seed: 1 });
      expect(leaks.manos).toBeGreaterThanOrEqual(2_000);
      expect(leaks.leaks.length).toBeGreaterThan(0);
    } finally {
      await crew.close();
    }
  });

  it("reports a failed job instead of hanging", async () => {
    const crew = new Crew(1);
    await expect(crew.all({ do: "gradient", mean: 0, sd: 1 })).rejects.toThrow(/needs a trainer/);
    await crew.close();
  });
});
