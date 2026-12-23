// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Pool } from "@juegos/lab/pool";
import { runTask, type Task } from "@juegos/lab/runner";
import { PRESETS } from "../bots/index.ts";
import { format, hedge, hedges } from "./hedge.ts";
import { truco } from "./play.ts";
import { distance, fingerprint, formatStyles, ownStyle } from "./style.ts";

const [prolijo, envidioso, cauteloso] = PRESETS;

describe("hedge", () => {
  it("measures the worst rivals and the distance to the best answer to each", () => {
    const rivals = ["a", "b", "c", "d"];
    const [spiky, flat] = hedges(["spiky", "flat"], rivals, [
      [0.9, 0.9, 0.9, 0.1],
      [0.6, 0.6, 0.6, 0.6],
    ]);
    expect(spiky.mean).toBeGreaterThan(flat.mean);
    expect(spiky.worstQuarter).toBe(0.1);
    expect(spiky.worst).toEqual({ rival: "d", rate: 0.1 });
    expect(spiky.worstRegret).toEqual({ rival: "d", regret: 0.5 });
    expect(flat.worstQuarter).toBe(0.6);
    expect(flat.regret).toBeCloseTo((3 * 0.3) / 4);
    expect(flat.worstRegret.regret).toBeCloseTo(0.3);
  });

  it("keeps every bot's games with the right rival", async () => {
    const run = (tasks: Task[]) => Promise.resolve(tasks.map((t) => runTask(truco, t)));
    const pool = { run } as unknown as Pool;
    const { rows, rates } = await hedge([prolijo, cauteloso], [prolijo, cauteloso], 120, 1, pool);
    expect(rates[0][1]).toBeGreaterThan(0.9); // prolijo runs over cauteloso
    expect(rates[1][0]).toBeCloseTo(1 - rates[0][1], 1);
    expect(rates[0][0]).toBeCloseTo(0.5, 1);
    expect(format(rows)).toContain("| cauteloso |");
  });
});

describe("style", () => {
  it("puts a bot next to itself and away from another", () => {
    const rivals = [envidioso];
    const print = (b: typeof prolijo, seed: number) => fingerprint(b, rivals, 60, seed);
    const same = distance(print(prolijo, 1), print(prolijo, 2));
    const other = distance(print(prolijo, 1), print(cauteloso, 1));
    expect(distance(print(prolijo, 1), print(prolijo, 1))).toBe(0);
    expect(same).toBeLessThan(0.05);
    expect(other).toBeGreaterThan(0.3);
  });

  it("says whether a bot has a style the table lacks", () => {
    const twin = { ...prolijo, name: "twin" };
    const report = ownStyle([twin], [prolijo, envidioso, cauteloso], 60, 1, [envidioso]);
    expect(report.cands[0].near[0]).toEqual({ name: "prolijo", distance: 0 });
    expect(report.bar).toBeGreaterThan(0);
    expect(formatStyles(report)).toMatch(/\| twin \|.*\| no \|/);
  });
});
