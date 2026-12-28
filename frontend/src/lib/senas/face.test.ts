// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mirrored, quantile, SenaTracker } from "./face";

describe("mirrored", () => {
  it("swaps every Left/Right pair and keeps the rest", () => {
    expect(mirrored({ mouthLeft: 1, jawOpen: 0.5 })).toEqual({ mouthRight: 1, jawOpen: 0.5 });
  });
});

describe("quantile", () => {
  it("picks the value below which a share of the values fall", () => {
    expect(quantile([3, 1, 2], 0.5)).toBe(2);
    expect(quantile([], 0.5)).toBe(0);
  });
});

describe("SenaTracker", () => {
  it("counts a seña held long enough, with how long it lasted", () => {
    const t = new SenaTracker(250);
    expect(t.update("sena_01", 0)).toBeNull();
    expect(t.update("sena_01", 200)).toBeNull();
    expect(t.holding).toBeNull();
    t.update("sena_01", 300);
    expect(t.holding?.sena).toBe("sena_01");
    expect(t.update(null, 1000)).toEqual({ sena: "sena_01", durationMs: 1000 });
    expect(t.holding).toBeNull();
  });

  it("gives whole milliseconds, which is all the server takes, from the camera's clock", () => {
    const t = new SenaTracker(250);
    t.update("sena_01", 1000.1);
    t.update("sena_01", 1300.3);
    expect(t.update(null, 1733.5000000059605)).toEqual({ sena: "sena_01", durationMs: 733 });
  });

  it("drops a seña too short to be one (a blink)", () => {
    const t = new SenaTracker(250);
    t.update("sena_02", 0);
    expect(t.update(null, 120)).toBeNull();
    expect(t.update("sena_02", 200)).toBeNull();
    expect(t.update(null, 300)).toBeNull();
  });

  it("ends one seña when the face moves to another", () => {
    const t = new SenaTracker(100);
    t.update("sena_06", 0);
    t.update("sena_06", 150);
    expect(t.update("sena_07", 400)).toEqual({ sena: "sena_06", durationMs: 400 });
    t.update("sena_07", 600);
    expect(t.holding?.sena).toBe("sena_07");
  });
});
