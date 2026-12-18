// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkGame } from "./conformance.ts";
import { DEFAULT_LADDER, evaluate, format } from "./eval.ts";
import type { LabGame } from "./game.ts";
import { Pool } from "./pool.ts";
import { nash, roundRobin } from "./ratings.ts";
import { runTask, type Task } from "./runner.ts";
import { tune } from "./tune.ts";
import { highcard } from "./testing/highcard.ts";

const stand = { family: "stand", name: "stand" };
const swap = { family: "swap", name: "swap", params: { below: 5 } };
const task = (over: Partial<Task> = {}): Task => ({
  metric: "win",
  seed: 1,
  from: 0,
  to: 400,
  target: 0,
  me: swap,
  opp: stand,
  ...over,
});

/** A pool that plays in this thread, for tests that don't need workers. */
const inline = (game: LabGame) =>
  ({ game, size: 2, run: async (ts: Task[]) => ts.map((t) => runTask(game, t)) }) as Pool;

describe("a game behind the contract", () => {
  it("passes the conformance checks", () => {
    expect(() => checkGame(highcard, swap, stand, { target: 0 })).not.toThrow();
  });

  it("is caught when its units are not reproducible", () => {
    const leaky: LabGame = {
      ...highcard,
      table: () => ({ play: () => Math.random() }),
    };
    expect(() => checkGame(leaky, swap, stand, { target: 0 })).toThrow(/same seed/);
  });

  it("cancels the deal's luck: a bot against itself breaks even on every unit", () => {
    const { values } = runTask(highcard, task({ me: stand }));
    expect(values.every((v) => v === 0)).toBe(true);
  });

  it("rejects a metric the game doesn't have", () => {
    expect(() => runTask(highcard, task({ metric: "partido" }))).toThrow(/no metric/);
  });
});

describe("evaluation", () => {
  it("pairs a candidate with a baseline and stops once the difference is clear", async () => {
    const r = await evaluate(
      {
        cand: swap,
        base: stand,
        pool: [stand, swap],
        metric: "win",
        seed: 3,
        target: 0,
        ladder: [200, 2_000],
        minEffect: 0.001,
      },
      inline(highcard),
    );
    expect(r.overall.diff!.mean).toBeGreaterThan(0);
    expect(r.stopped).toBe("clear");
    expect(format(r, highcard)).toMatch(/swap vs stand: \+\d+\.\d% .* \(better\)/);
    expect(DEFAULT_LADDER[0]).toBeGreaterThan(0);
  });

  it("runs on worker threads that import the game by its module", async () => {
    const pool = new Pool(highcard, 2);
    try {
      const tasks = [task({ to: 100 }), task({ from: 100, to: 200 })];
      const results = await pool.run(tasks);
      const inThread = tasks.map((t) => runTask(highcard, t));
      expect(results.map((r) => [...r.values])).toEqual(inThread.map((r) => [...r.values]));
    } finally {
      await pool.close();
    }
  });
});

describe("tuning", () => {
  it("finds the swap threshold that wins most", async () => {
    const trials = await tune(
      {
        space: { bot: swap, params: { below: { min: 0, max: 9, int: true } } },
        pool: [stand],
        metric: "points",
        seed: 5,
        target: 0,
        units: 300,
        population: 12,
        generations: 4,
      },
      inline(highcard),
    );
    // Swapping is worth it below the deck's mean (4.5): the best threshold is 5.
    expect(trials[0].params.below).toBeGreaterThanOrEqual(4);
    expect(trials[0].params.below).toBeLessThanOrEqual(6);
  });
});

describe("ratings", () => {
  it("rate the stronger bot higher and solve the meta-game", async () => {
    const r = await roundRobin(
      [{ family: "stand", name: "random" }, swap],
      { metric: "win", units: 400, seed: 2, target: 0 },
      inline(highcard),
    );
    expect(r.bots[0].name).toBe("swap");
    expect(r.bots[1].rating).toBeCloseTo(1000); // anchored on "random"
    expect(r.games[0][1]).toBe(800);
    // Rock, paper, scissors: the equilibrium is a third each.
    const mix = nash([
      [0, -1, 1],
      [1, 0, -1],
      [-1, 1, 0],
    ]);
    for (const p of mix) expect(p).toBeCloseTo(1 / 3, 2);
  });
});

describe("the package", () => {
  it("imports nothing outside itself but Node's built-ins", () => {
    const dir = fileURLToPath(new URL("./", import.meta.url));
    const files = readdirSync(dir, { recursive: true, encoding: "utf8" }).filter((f) =>
      f.endsWith(".ts"),
    );
    for (const f of files) {
      const text = readFileSync(dir + f, "utf8");
      for (const [, from] of text.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)) {
        expect(
          from.startsWith("./") ||
            from.startsWith("../") ||
            from.startsWith("node:") ||
            from === "vitest",
          `${f} imports ${from}`,
        ).toBe(true);
        if (from.startsWith("../")) expect(f, `${f} imports ${from}`).toMatch(/\//);
      }
    }
  });
});
