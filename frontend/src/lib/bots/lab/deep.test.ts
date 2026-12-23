// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DeepBot, DeepNet, MOVES, type HistoryKind, type Sparse } from "../bots/deep.ts";
import "../bots/deepsearch.ts";
import { build, Observation, observe } from "../bots/index.ts";
import type { RlBot } from "../bots/rl.ts";
import { SmartBot } from "../bots/smart.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";
import { defaultPool, nameOf, resolve } from "./catalog.ts";
import { HELD_OUT } from "./compare.ts";
import {
  DeepHand,
  DEFAULTS,
  episodeGradient,
  teacherPolicy,
  type Collected,
  type Episode,
  type LossOptions,
  type LossStats,
} from "./deep.ts";

/** Real positions of one partido, with made-up worths. */
function episode(net: DeepNet, rng: Rng): Episode {
  const bot = new DeepBot(net, true, true);
  const rival = build({ family: "scorekeeper" });
  const obs = new Observation();
  const e: Episode = { tokens: [], steps: [] };
  const p = new Partido(30, 0);
  while (!p.finished && e.steps.length < 25) {
    const d = p.deal(rng);
    while (!d.finished) {
      observe(d, d.toAct, obs);
      if (d.toAct === 1) {
        d.apply(rival.act(obs, rng));
        continue;
      }
      const action = bot.act(obs);
      const x = { at: bot.x.at.slice(), value: bot.x.value.slice(), n: bot.x.n } as Sparse;
      const gain = new Float32Array(MOVES).map(() => rng.next() - 0.5);
      const was = bot.p.slice();
      e.steps.push({ x, mask: bot.mask.slice(), seen: bot.recall.seen, gain, was });
      d.apply(action);
    }
    p.close();
  }
  e.tokens = bot.recall.tokens.slice();
  return e;
}

/** The loss whose gradient `episodeGradient` works out, written out plainly. */
function loss(net: DeepNet, e: Episode, o: LossOptions, scale: number): number {
  const contexts = [new Float32Array(32)];
  let state = contexts[0];
  for (const t of e.tokens) {
    state = net.step(state, t).after as Float32Array<ArrayBuffer>;
    contexts.push(DeepNet.readable(net.shape, state, contexts.length) as Float32Array<ArrayBuffer>);
  }
  const p = new Float32Array(MOVES);
  let sum = 0;
  for (const s of e.steps) {
    net.forward(s.x, net.shape.history === "stats" ? null : contexts[s.seen], s.mask, p);
    for (let a = 0; a < MOVES; a++) {
      if (!s.mask[a]) continue;
      if (o.learn === "value") sum += 0.5 * (net.logits[a] - s.gain![a] / scale) ** 2;
      else {
        const lp = Math.log(p[a]);
        sum +=
          p[a] * (-s.gain![a] / scale + o.entropy * lp + o.proximal * (lp - Math.log(s.was![a])));
      }
    }
  }
  return sum;
}

describe("the deep net's gradient", () => {
  const cases: [HistoryKind, "policy" | "value"][] = [
    ["stats", "policy"],
    ["stats", "value"],
    ["set", "policy"],
    ["gru", "policy"],
  ];
  it.each(cases)("matches finite differences (%s, %s)", (history, learn) => {
    const rng = new Rng(3);
    const net = new DeepNet({ hidden: 8, history }).init(rng);
    const e = episode(net, rng);
    expect(e.steps.length).toBeGreaterThan(10);
    const o = { ...DEFAULTS, learn, entropy: 0.1 };
    // Away from the policy that played.
    for (let i = 0; i < net.w.length; i++) net.w[i] += (rng.next() - 0.5) * 0.05;
    const g = new Float32Array(net.w.length);
    const stats = { steps: 0, loss: 0, entropy: 0, kl: 0 };
    episodeGradient(net, e, g, o, 1, null, stats);
    // Along random directions, so every block counts.
    for (const name of Object.keys(net.at)) {
      const from = net.at[name];
      const ends = Object.values(net.at).filter((x) => x > from);
      const to = ends.length ? Math.min(...ends) : net.w.length;
      const dir = new Float32Array(net.w.length);
      for (let i = from; i < to; i++) dir[i] = rng.next() - 0.5;
      const h = 1e-2 / Math.sqrt(to - from);
      const kept = net.w.slice();
      for (let i = from; i < to; i++) net.w[i] = kept[i] + h * dir[i];
      const up = loss(net, e, o, 1);
      for (let i = from; i < to; i++) net.w[i] = kept[i] - h * dir[i];
      const down = loss(net, e, o, 1);
      net.w.set(kept);
      let exact = 0;
      for (let i = from; i < to; i++) exact += g[i] * dir[i];
      const measured = (up - down) / (2 * h);
      expect(Math.abs(measured - exact), `${name}: ${measured} vs ${exact}`).toBeLessThan(
        0.03 + 0.05 * Math.abs(exact),
      );
    }
  });
});

describe("the teacher's policy", () => {
  it("is the rl bot's, the card being the one its rule plays", () => {
    const spec = resolve("rl-improve-0097");
    const teacher = build({ ...spec, name: undefined }) as RlBot;
    const same = build(spec);
    const bot = new DeepBot(new DeepNet({ hidden: 4, history: "stats" }));
    const rule = new SmartBot({ lead1: "low", lead2: "low" });
    const obs = new Observation();
    const rng = new Rng(5);
    const p = new Partido(30, 0);
    let seen = 0;
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) {
        observe(d, d.toAct, obs);
        if (d.toAct === 1) {
          d.apply(obs.legal[rng.int(obs.nLegal)]);
          continue;
        }
        bot.think(obs);
        const policy = teacherPolicy(teacher, obs, rng, bot.slots, rule);
        const sum = policy.reduce((a, b) => a + b, 0);
        expect(sum).toBeCloseTo(1, 3);
        for (let a = 0; a < MOVES; a++) if (!bot.mask[a]) expect(policy[a]).toBe(0);
        seen++;
        d.apply(same.act(obs, rng));
      }
      p.close();
    }
    expect(seen).toBeGreaterThan(10);
  });
});

describe("a training thread", () => {
  it.each(["policy", "value"] as const)("plays, prices every move and learns (%s)", (learn) => {
    const shape = { hidden: 8, history: "gru" as const };
    const net = new DeepNet(shape).init(new Rng(1));
    const share = () => new SharedArrayBuffer(net.w.length * 4);
    const [w, avg, g] = [share(), share(), share()];
    new Float32Array(w).set(net.w);
    new Float32Array(avg).set(net.w);
    const pool = [{ family: "scorekeeper", name: "scorekeeper" }];
    const hand = new DeepHand();
    hand.handle({ do: "start", o: { ...DEFAULTS, shape, pool, learn }, w, avg, g, hand: 0 });
    // A chance of the partido that grows with the lead is all this needs.
    const W = new Float64Array(31 * 31 * 2);
    for (let a = 0; a < 31; a++)
      for (let b = 0; b < 31; b++)
        W.fill(0.5 + (a - b) / 60, (a * 31 + b) * 2, (a * 31 + b) * 2 + 2);
    hand.handle({ do: "rivals", W, poolW: [W] });
    const got = hand.handle({ do: "collect", partidos: 6, wins: [0.5] }) as Collected;
    expect(got.steps).toBeGreaterThan(20);
    expect(got.squares).toBeGreaterThan(0);
    const all = [0, 1].map(
      (part) => hand.handle({ do: "gradient", part, parts: 2, scale: 0.1, epoch: 0 }) as LossStats,
    );
    expect(all[0].steps + all[1].steps).toBe(got.steps);
    expect(new Float32Array(g).some((v) => v !== 0)).toBe(true);
    expect(new Float32Array(g).every(Number.isFinite)).toBe(true);
  });
});

describe("the search on top of a deep net", () => {
  it("plays legal moves, and with eta 0 is the net alone", () => {
    const shape = { hidden: 8, history: "stats" as const };
    const weights = new DeepNet(shape).init(new Rng(2)).toString();
    const params = { ...shape, weights };
    const alone = build({ family: "deep", params });
    const still = build({ family: "deepsearch", params: { ...params, eta: 0 } });
    const search = build({ family: "deepsearch", params: { ...params, samples: 4 } });
    const obs = new Observation();
    const rng = new Rng(4);
    const p = new Partido(30, 0);
    while (!p.finished) {
      const d = p.deal(rng);
      while (!d.finished) {
        observe(d, d.toAct, obs);
        if (d.toAct === 0) {
          const a = alone.act(obs, rng);
          expect(still.act(obs, rng)).toBe(a);
          d.apply(a);
          continue;
        }
        const a = search.act(obs, rng);
        expect(obs.isLegal(a)).toBe(true);
        d.apply(a);
      }
      p.close();
    }
  });
});

it("no held-out bot is one a deep run trains against", () => {
  const trained = new Set(defaultPool().map(nameOf));
  for (const name of HELD_OUT) {
    expect(trained.has(name)).toBe(false);
    expect(nameOf(resolve(name))).toBe(name);
  }
});
