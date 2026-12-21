// @vitest-environment node
import { checkGame } from "@juegos/lab/conformance";
import { runTask } from "@juegos/lab/runner";
import { describe, expect, it } from "vitest";
import { BASELINES } from "../bots/bots.ts";
import escoba from "./play.ts";

describe("escoba's lab adapter", () => {
  it("passes the lab's conformance checks", () => {
    checkGame(escoba, BASELINES.dificil, BASELINES.facil, { target: 15, units: 20 });
  });

  it("scores the server's dificil over facil", () => {
    const task = { metric: "partida", seed: 3, from: 0, to: 60, target: 15 };
    const r = runTask(escoba, { ...task, me: BASELINES.dificil, opp: BASELINES.facil });
    const mean = r.values.reduce((a, b) => a + b, 0) / r.values.length;
    expect(mean).toBeGreaterThan(0.2);
  });

  it("plays every family without an illegal move", () => {
    for (const name of ["heur", "normal", "random"]) {
      const r = runTask(escoba, {
        metric: "mano",
        seed: 5,
        from: 0,
        to: 10,
        target: 15,
        me: BASELINES[name],
        opp: { family: "pimc", params: { samples: 2 } },
      });
      expect(r.values).toHaveLength(10);
    }
  });
});
