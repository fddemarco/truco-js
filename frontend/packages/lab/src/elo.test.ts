// @vitest-environment node
import { describe, expect, it } from "vitest";
import { expected, fit, tierOf, update } from "./elo.ts";
import { Rng } from "./rng.ts";

describe("elo", () => {
  it("expect 10 to 1 at a 400-point gap, and even at equal ratings", () => {
    expect(expected(1400, 1000)).toBeCloseTo(10 / 11, 6);
    expect(expected(1200, 1200)).toBe(0.5);
    expect(expected(1000, 1300) + expected(1300, 1000)).toBeCloseTo(1, 12);
  });

  it("move a player up after an upset and down after a loss it was expected to win", () => {
    expect(update(1000, 1400, 1)).toBeCloseTo(1000 + 32 * (10 / 11), 6);
    expect(update(1400, 1000, 0)).toBeLessThan(1400);
  });

  it("fit recovers the ratings that generated a round robin, anchored on random", () => {
    const truth = [1000, 1200, 1500, 1800];
    const names = ["random", "b", "c", "d"];
    const rng = new Rng(3);
    const wins = truth.map(() => [0, 0, 0, 0]);
    const games = truth.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        for (let g = 0; g < 20_000; g++) {
          const iWins = rng.next() < expected(truth[i], truth[j]);
          wins[iWins ? i : j][iWins ? j : i]++;
          games[i][j]++;
          games[j][i]++;
        }
      }
    }
    const r = fit(names, wins, games);
    expect(r[0].rating).toBeCloseTo(1000, 6);
    for (let i = 1; i < 4; i++) expect(Math.abs(r[i].rating - truth[i])).toBeLessThan(15);
    expect(r[3].error).toBeGreaterThan(0);
  });

  it("give a finite rating to a bot that never wins", () => {
    const r = fit(
      ["random", "x"],
      [
        [0, 10],
        [0, 0],
      ],
      [
        [0, 10],
        [10, 0],
      ],
    );
    expect(Number.isFinite(r[1].rating)).toBe(true);
    expect(r[1].rating).toBeLessThan(1000);
  });

  it("sort ratings into tiers", () => {
    expect([1000, 1300, 1600].map(tierOf)).toEqual(["low", "medium", "high"]);
  });
});
