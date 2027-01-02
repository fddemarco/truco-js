// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  features,
  geometry,
  LM,
  MOUTH_H,
  MOUTH_W,
  mouthBox,
  NOSE_H,
  NOSE_W,
  pixels,
} from "./features";
import { syntheticSession } from "./synthetic";

const face = () => syntheticSession().frames[0];

/** Move, scale and rotate every landmark (a face further away, tilted). */
function transform(lm: ArrayLike<number>, scale: number, angle: number, dx: number) {
  const out = Array.from(lm);
  for (let i = 0; i < out.length; i += 3) {
    const x = out[i] - 0.5;
    const y = out[i + 1] - 0.5;
    out[i] = 0.5 + dx + scale * (x * Math.cos(angle) - y * Math.sin(angle));
    out[i + 1] = 0.5 + scale * (x * Math.sin(angle) + y * Math.cos(angle));
    out[i + 2] *= scale;
  }
  return out;
}

describe("geometry", () => {
  const view = { w: 640, h: 640 };

  it("doesn't change with the face's distance, place or tilt", () => {
    const lm = face().lm!;
    const a = geometry(lm, view);
    const b = geometry(transform(lm, 0.6, 0.3, 0.1), view);
    for (const k of Object.keys(a)) expect(b[k]).toBeCloseTo(a[k], 5);
  });

  it("sees the upper lip pulled up to the nose (wrinkled nose, C.2 signal 12)", () => {
    const lm = Array.from(face().lm!);
    const before = geometry(lm, view)["g.noseLip"];
    lm[LM.lipTop * 3 + 1] -= 0.01;
    expect(geometry(lm, view)["g.noseLip"]).toBeLessThan(before);
  });

  it("sees the lower lip's red get thinner (bitten lip, C.2 signal 05)", () => {
    const lm = Array.from(face().lm!);
    const before = geometry(lm, view)["g.lowerLip"];
    lm[LM.lipBottom * 3 + 1] -= 0.01;
    expect(geometry(lm, view)["g.lowerLip"]).toBeLessThan(before);
  });

  it("measures in the image's pixels, not its 0-1 units", () => {
    const lm = face().lm!;
    const wide = mouthBox(lm, { w: 1280, h: 640 });
    const square = mouthBox(lm, { w: 640, h: 640 });
    expect(wide.w).toBeCloseTo(square.w * 2);
    expect(wide.h).toBeCloseTo(square.h);
  });
});

describe("pixels", () => {
  function mouthCrop(paint: (x: number, y: number) => [number, number, number]) {
    const out = new Uint8Array(MOUTH_W * MOUTH_H * 3);
    for (let y = 0; y < MOUTH_H; y++)
      for (let x = 0; x < MOUTH_W; x++) out.set(paint(x, y), (y * MOUTH_W + x) * 3);
    return out;
  }
  const skin: [number, number, number] = [180, 130, 110];
  const inner = (x: number, y: number) => x > 4 && x < MOUTH_W - 5 && y > 2 && y < MOUTH_H - 3;

  it("finds teeth showing over the lower lip", () => {
    const lips = mouthCrop((x, y) => (inner(x, y) ? [170, 60, 70] : skin));
    const bite = mouthCrop((x, y) =>
      inner(x, y) ? (y < MOUTH_H / 2 + 2 ? [235, 230, 225] : [170, 60, 70]) : skin,
    );
    expect(pixels(lips)["p.teeth"]).toBe(0);
    expect(pixels(bite)["p.teeth"]).toBeGreaterThan(0.2);
    expect(pixels(bite)["p.lipRed"]).toBeLessThan(pixels(lips)["p.lipRed"]);
  });

  it("finds creases on the nose bridge", () => {
    const smooth = new Uint8Array(NOSE_W * NOSE_H).fill(150);
    const creased = smooth.map((_, i) => (Math.floor(i / NOSE_W) % 3 === 0 ? 110 : 150));
    expect(pixels(undefined, smooth)["p.noseCrease"]).toBe(0);
    expect(pixels(undefined, creased)["p.noseCrease"]).toBeGreaterThan(0.1);
  });

  it("skips crops of the wrong size", () => {
    expect(pixels(new Uint8Array(10), new Uint8Array(10))).toEqual({});
  });
});

describe("features", () => {
  it("is null without a face, and mirrors blendshapes on request", () => {
    expect(features({ t: 0, bs: null }, { w: 1, h: 1 })).toBeNull();
    const f = features({ t: 0, bs: { eyeBlinkLeft: 1 } }, { w: 1, h: 1 }, true)!;
    expect(f.eyeBlinkRight).toBe(1);
    expect(f.eyeBlinkLeft).toBeUndefined();
  });
});
