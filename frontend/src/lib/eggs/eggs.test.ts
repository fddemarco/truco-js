import { describe, expect, it } from "vitest";
import { eggBetween, eggMarks, EGGS, GAITS, GAP_MAX, GAP_MIN, walkAcross } from "./eggs";

describe("eggMarks", () => {
  it("puts one every 10 to 15 points, both sides' together, before the last point", () => {
    for (const target of [15, 30]) {
      for (let g = 0; g < 200; g++) {
        const at = eggMarks(`game-${g}`, target).map((m) => m.at);
        expect(at.length).toBeGreaterThanOrEqual(target === 30 ? 3 : 1);
        at.forEach((p, i) => {
          const gap = p - (at[i - 1] ?? 0);
          expect(gap).toBeGreaterThanOrEqual(GAP_MIN);
          expect(gap).toBeLessThanOrEqual(GAP_MAX);
        });
        expect(at.at(-1)).toBeLessThan(2 * target - 1);
      }
    }
  });

  it("is the same for everyone in a game, different between games, and brings them all before one comes back", () => {
    expect(eggMarks("abc", 30)).toEqual(eggMarks("abc", 30));
    const games = Array.from({ length: 200 }, (_, g) => eggMarks(`game-${g}`, 30));
    for (const marks of games)
      expect(new Set(marks.map((m) => m.egg)).size).toBe(Math.min(marks.length, EGGS.length));
    expect(new Set(games.map((m) => m[0].egg))).toEqual(new Set(EGGS));
  });
});

describe("eggBetween", () => {
  const marks = [
    { at: 12, egg: "tero" as const },
    { at: 24, egg: "mate" as const },
  ];
  it("gives the one whose points were reached, the last of several, or none", () => {
    expect(eggBetween(marks, 0, 11)).toBeNull();
    expect(eggBetween(marks, 11, 12)).toBe("tero");
    expect(eggBetween(marks, 12, 23)).toBeNull();
    expect(eggBetween(marks, 5, 30)).toBe("mate");
  });
});

describe("walkAcross", () => {
  const small = { width: 1920, left: 660, right: 1500 }; // one against one
  const full = { width: 1920, left: 376, right: 1833 }; // three against three
  it("goes in at the left, stops before the table, and comes out at the right", () => {
    const walk = walkAcross(small, 240, GAITS.tero);
    expect(walk.points[0].x).toBeLessThanOrEqual(-240);
    expect(walk.points.at(-1)!.x).toBeGreaterThanOrEqual(1920);
    expect(walk.points.at(-1)!.at).toBe(walk.ms);
    const stopped = walk.points.filter((p) => p.at === walk.stop!.from || p.at === walk.stop!.to);
    expect(stopped.map((p) => p.x)).toEqual([210, 210]);
    expect(walk.points.some((p) => p.back)).toBe(false);
  });

  it("goes back the way it came when there is no floor at the right", () => {
    const walk = walkAcross(full, 240, GAITS.tero);
    expect(Math.max(...walk.points.map((p) => p.x))).toBe(376); // all of it under the table
    expect(walk.points.at(-1)).toMatchObject({ x: -336, back: true });
  });

  it("follows the animations' pace, and never goes back in time", () => {
    for (const floor of [small, full])
      for (const gait of Object.values(GAITS)) {
        const walk = walkAcross(floor, 240, gait);
        expect(walkAcross(floor, 240, gait, 0.5).ms).toBeCloseTo(walk.ms / 2);
        walk.points.reduce((a, b) => (expect(b.at).toBeGreaterThanOrEqual(a.at), b));
      }
  });
});
