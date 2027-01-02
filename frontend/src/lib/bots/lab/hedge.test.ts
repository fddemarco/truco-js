// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Pool } from "@games/lab/pool";
import { runTask, type Task } from "@games/lab/runner";
import { PRESETS } from "../bots/index.ts";
import { format, hedge, hedges } from "./hedge.ts";
import { truco } from "./play.ts";
import { distance, fingerprint, formatStyles, ownStyle } from "./style.ts";

const [tidy, envidoLover, cautious] = PRESETS;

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
    const { rows, rates } = await hedge([tidy, cautious], [tidy, cautious], 120, 1, pool);
    expect(rates[0][1]).toBeGreaterThan(0.9); // tidy runs over cautious
    expect(rates[1][0]).toBeCloseTo(1 - rates[0][1], 1);
    expect(rates[0][0]).toBeCloseTo(0.5, 1);
    expect(format(rows)).toContain("| cautious |");
  });
});

describe("style", () => {
  it("puts a bot next to itself and away from another", () => {
    const rivals = [envidoLover];
    const print = (b: typeof tidy, seed: number) => fingerprint(b, rivals, 60, seed);
    const same = distance(print(tidy, 1), print(tidy, 2));
    const other = distance(print(tidy, 1), print(cautious, 1));
    expect(distance(print(tidy, 1), print(tidy, 1))).toBe(0);
    expect(same).toBeLessThan(0.05);
    expect(other).toBeGreaterThan(0.3);
  });

  it("says whether a bot has a style the table lacks", () => {
    const twin = { ...tidy, name: "twin" };
    const report = ownStyle([twin], [tidy, envidoLover, cautious], 60, 1, [envidoLover]);
    expect(report.cands[0].near[0]).toEqual({ name: "tidy", distance: 0 });
    expect(report.bar).toBeGreaterThan(0);
    expect(formatStyles(report)).toMatch(/\| twin \|.*\| no \|/);
  });
});
