// @vitest-environment node
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { homeOf, mapSrc, placeOf, roadOf, townOf, tripOf, whereIs, zoomOf } from "./journey";
import { TIER_IDS, TIERS } from "./tiers";

const next = (rival: number, leg = 0) =>
  ({ kind: "match", rival, leg, won: [0, 0] as [number, number] }) as const;

describe("the maps", () => {
  it("have every league, its rivals and the player's home", () => {
    for (const tier of TIER_IDS) {
      expect(existsSync(`static${mapSrc(tier)}`), tier).toBe(true);
      const town = townOf(tier);
      // Only who travels needs the rivals' places, and time to reach them.
      expect(TIERS[tier].trip === 0, tier).toBe(!!town);
      for (const point of town ? [town] : roadOf(tier, TIERS[tier].rivals))
        for (const n of point) {
          expect(n, tier).toBeGreaterThan(0);
          expect(n, tier).toBeLessThan(100);
        }
    }
  });

  it("zoom out of the league before and into the one after", () => {
    expect(zoomOf("national", "national")).toBe("none");
    expect(zoomOf("neighborhood", "provincial")).toMatch(/scale\(0\.14/);
    expect(zoomOf("national", "provincial")).toMatch(/scale\(7\)/);
  });
});

describe("the player on the road", () => {
  const road = roadOf("neighborhood", TIERS.neighborhood.rivals);
  const [first, second, third] = TIERS.neighborhood.rivals.map((rival) =>
    placeOf("neighborhood", rival),
  );

  it("starts at home", () => {
    expect(whereIs(road, null, false)).toEqual(homeOf("neighborhood"));
    expect(whereIs(road, next(1), true)).toEqual(homeOf("neighborhood"));
  });
  it("waits in the town before, and then is in the next one", () => {
    expect(whereIs(road, next(2), true)).toEqual(first);
    expect(whereIs(road, next(2), false)).toEqual(second);
    expect(tripOf(road, next(2))).toEqual([first, second]);
  });
  it("goes back to the first one from the last, for the second leg", () => {
    expect(whereIs(road, next(1, 1), true)).toEqual(third);
    expect(tripOf(road, next(1, 1))).toEqual([third, first]);
    expect(tripOf(road, next(2, 1))).toEqual([first, second]);
  });
  it("stays with the last one, and goes nowhere to settle a tie", () => {
    expect(whereIs(road, { kind: "won" }, false)).toEqual(third);
    const tie = { ...next(2), kind: "playoff" } as const;
    expect(whereIs(road, tie, true)).toEqual(second);
    expect(tripOf(road, tie)).toBeNull();
  });
});
