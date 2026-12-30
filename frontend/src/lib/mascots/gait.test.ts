// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORE, HIND, RISE } from "./drawing";
import { bobAt, jointsAt, strideOf, type Limb } from "./gait";

const RAD = Math.PI / 180;
const css = readFileSync(new URL("./mascots.css", import.meta.url), "utf8");

/** Where the foot's joint ends up on the page, from the joints' turns, as the browser draws them. */
function footOf(limb: Limb, t: number) {
  let { x, y } = limb.hip;
  let angle = 0;
  jointsAt(limb, t, RISE).forEach((turn, i) => {
    angle += turn;
    const long = limb.bones[i] ?? 0;
    x -= long * Math.sin(angle * RAD);
    y += long * Math.cos(angle * RAD);
  });
  return { x, y: y + bobAt(t, RISE), toes: angle };
}
const moments = Array.from({ length: 96 }, (_, i) => i / 96);

describe.each([HIND, FORE])("Nocturna's leg: $name", (limb) => {
  const onFloor = moments.filter((t) => t < limb.duty - 0.02);

  it("doesn't slide on the floor", () => {
    const stride = strideOf(limb);
    const landed = footOf(limb, limb.phase).x;
    for (const t of onFloor)
      // Back in her drawing just what she goes forward on the page.
      expect(footOf(limb, limb.phase + t).x + stride * t).toBeCloseTo(landed, 1);
  });

  it("stands on the floor, and never goes under it", () => {
    for (const t of moments) expect(footOf(limb, t).y).toBeLessThanOrEqual(180 - limb.sole + 0.01);
    for (const t of onFloor.filter((t) => footOf(limb, limb.phase + t).toes === 0))
      expect(footOf(limb, limb.phase + t).y).toBeCloseTo(180 - limb.sole, 1);
  });

  it("ends as it starts, with no jump on the way", () => {
    for (const t of moments) {
      const next = jointsAt(limb, t + 1 / 96, RISE);
      jointsAt(limb, t, RISE).forEach((turn, i) =>
        expect(Math.abs(next[i] - turn)).toBeLessThan(25),
      );
    }
  });

  it("takes the time that its way takes", () => {
    const stride = Number(/\.mascot\.cat \{[^}]*--stride: ([\d.]+)/.exec(css)?.[1]);
    expect(stride).toBeCloseTo(strideOf(limb), 0);
  });
});
