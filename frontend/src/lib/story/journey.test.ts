// @vitest-environment node
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { homeOf, mapSrc, placeOf, roadOf, whereIs, zoomOf } from "./journey";
import { TIER_IDS, TIERS } from "./tiers";

const next = (rival: number) =>
  ({ kind: "match", rival, won: [0, 0] as [number, number] }) as const;

describe("the maps", () => {
  it("have every league, its rivals and the player's home", () => {
    for (const tier of TIER_IDS) {
      expect(existsSync(`static${mapSrc(tier)}`), tier).toBe(true);
      for (const point of roadOf(tier, TIERS[tier].rivals))
        for (const n of point) {
          expect(n, tier).toBeGreaterThan(0);
          expect(n, tier).toBeLessThan(100);
        }
    }
  });

  it("zoom out of the league before and into the one after", () => {
    expect(zoomOf("nacional", "nacional")).toBe("none");
    expect(zoomOf("barrial", "provincial")).toMatch(/scale\(0\.14/);
    expect(zoomOf("nacional", "provincial")).toMatch(/scale\(7\)/);
  });
});

describe("the player on the road", () => {
  const road = roadOf("barrial", TIERS.barrial.rivals);
  const [first, second, third] = TIERS.barrial.rivals.map((rival) => placeOf("barrial", rival));

  it("starts at home", () => {
    expect(whereIs(road, null, 0)).toEqual(homeOf("barrial"));
    expect(whereIs(road, next(1), 1)).toEqual(homeOf("barrial"));
  });
  it("goes from one rival to the next as the trip goes by", () => {
    const start = whereIs(road, next(2), 1);
    expect(start[0]).toBeCloseTo(first[0]);
    expect(start[1]).toBeCloseTo(first[1]);
    const [x, y] = whereIs(road, next(2), 0.5);
    expect(x).toBeCloseTo((first[0] + second[0]) / 2);
    expect(y).toBeCloseTo((first[1] + second[1]) / 2);
    expect(whereIs(road, next(2), 0)).toEqual(second);
  });
  it("stays with the last one, and goes nowhere to settle a tie", () => {
    expect(whereIs(road, { kind: "won" }, 0)).toEqual(third);
    expect(whereIs(road, { ...next(2), kind: "playoff" }, 1)).toEqual(second);
  });
});
