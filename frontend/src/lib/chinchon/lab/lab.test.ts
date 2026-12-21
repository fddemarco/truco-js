// @vitest-environment node
import { checkGame } from "@juegos/lab/conformance";
import { runTask } from "@juegos/lab/runner";
import { describe, expect, it } from "vitest";
import { BASELINES } from "../bots/bots.ts";
import chinchon from "./play.ts";

const mean = (xs: ArrayLike<number>) => Array.from(xs).reduce((a, b) => a + b, 0) / xs.length;

describe("chinchón's lab adapter", () => {
  it("passes the lab's conformance checks", () => {
    checkGame(chinchon, BASELINES.dificil, BASELINES.random, { target: 100, units: 6 });
  });

  it("scores the server's dificil over random", () => {
    const task = { metric: "mano", seed: 3, from: 0, to: 40, target: 100 };
    const r = runTask(chinchon, { ...task, me: BASELINES.dificil, opp: BASELINES.random });
    expect(mean(r.values)).toBeGreaterThan(5);
  });

  it("plays every family without an illegal move", () => {
    for (const name of Object.keys(BASELINES)) {
      const r = runTask(chinchon, {
        metric: "mano",
        seed: 5,
        from: 0,
        to: 6,
        target: 100,
        me: BASELINES[name],
        opp: BASELINES.heur,
      });
      expect(r.values).toHaveLength(6);
    }
  });
});
