// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MOUTH_H, MOUTH_W, NOSE_H, NOSE_W } from "./features";
import { CROPS_H, CROPS_W, FramePacer, splitCrops } from "./frames";

describe("FramePacer", () => {
  it("reads every other frame of a 30 fps camera at 15 fps", () => {
    const pacer = new FramePacer(15);
    const taken = Array.from({ length: 30 }, (_, i) => pacer.take(i * (1000 / 30))).filter(Boolean);
    expect(taken).toHaveLength(15);
  });

  it("tolerates frames that come a little early", () => {
    const pacer = new FramePacer(15);
    expect(pacer.take(0)).toBe(true);
    expect(pacer.take(60)).toBe(true); // 66.7 ms is the period: 60 is close enough
    expect(pacer.take(80)).toBe(false);
  });

  it("reads every frame without a cap, and starts over on reset", () => {
    const free = new FramePacer(0);
    expect([0, 1, 2].every((t) => free.take(t))).toBe(true);
    const pacer = new FramePacer(10);
    expect(pacer.take(500)).toBe(true);
    pacer.reset();
    expect(pacer.take(510)).toBe(true);
  });
});

describe("splitCrops", () => {
  it("takes the mouth as RGB from the left and the nose as grey from the right", () => {
    const rgba = new Uint8ClampedArray(CROPS_W * CROPS_H * 4);
    for (let y = 0; y < CROPS_H; y++)
      for (let x = 0; x < CROPS_W; x++) {
        const i = (y * CROPS_W + x) * 4;
        if (x < MOUTH_W) rgba.set([200, 10, 20, 255], i);
        else rgba.set([100, 100, 100, 255], i);
      }
    const { mouth, nose } = splitCrops(rgba, true, true);
    expect(mouth).toHaveLength(MOUTH_W * MOUTH_H * 3);
    expect(Array.from(mouth!.slice(0, 3))).toEqual([200, 10, 20]);
    expect(Array.from(mouth!.slice(-3))).toEqual([200, 10, 20]);
    expect(nose).toHaveLength(NOSE_W * NOSE_H);
    expect(new Set(nose)).toEqual(new Set([100]));
  });

  it("leaves out a crop whose box was too small to cut", () => {
    const rgba = new Uint8ClampedArray(CROPS_W * CROPS_H * 4);
    expect(splitCrops(rgba, false, true)).not.toHaveProperty("mouth");
    expect(splitCrops(rgba, true, false)).not.toHaveProperty("nose");
  });
});
