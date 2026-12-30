// @vitest-environment node
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { homeOf, mapSrc, placeOf, roadOf, tripOf, whereIs, zoomOf } from "./journey";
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
    expect(whereIs(road, null, false)).toEqual(homeOf("barrial"));
    expect(whereIs(road, next(1), true)).toEqual(homeOf("barrial"));
  });
  it("waits in the town before, and then is in the next one", () => {
    expect(whereIs(road, next(2), true)).toEqual(first);
    expect(whereIs(road, next(2), false)).toEqual(second);
    expect(tripOf(road, next(2))).toEqual([first, second]);
  });
  it("stays with the last one, and goes nowhere to settle a tie", () => {
    expect(whereIs(road, { kind: "won" }, false)).toEqual(third);
    const tie = { ...next(2), kind: "playoff" } as const;
    expect(whereIs(road, tie, true)).toEqual(second);
    expect(tripOf(road, tie)).toBeNull();
  });
});
