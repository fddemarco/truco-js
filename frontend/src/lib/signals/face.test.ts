// @vitest-environment node
import { describe, expect, it } from "vitest";
import { mirrored, quantile, SignalTracker } from "./face";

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

describe("SignalTracker", () => {
  it("counts a signal held long enough, with how long it lasted", () => {
    const t = new SignalTracker(250);
    expect(t.update("signal_01", 0)).toBeNull();
    expect(t.update("signal_01", 200)).toBeNull();
    expect(t.holding).toBeNull();
    t.update("signal_01", 300);
    expect(t.holding?.signal).toBe("signal_01");
    expect(t.update(null, 1000)).toEqual({ signal: "signal_01", durationMs: 1000 });
    expect(t.holding).toBeNull();
  });

  it("gives whole milliseconds, which is all the server takes, from the camera's clock", () => {
    const t = new SignalTracker(250);
    t.update("signal_01", 1000.1);
    t.update("signal_01", 1300.3);
    expect(t.update(null, 1733.5000000059605)).toEqual({ signal: "signal_01", durationMs: 733 });
  });

  it("drops a signal too short to be one (a blink)", () => {
    const t = new SignalTracker(250);
    t.update("signal_02", 0);
    expect(t.update(null, 120)).toBeNull();
    expect(t.update("signal_02", 200)).toBeNull();
    expect(t.update(null, 300)).toBeNull();
  });

  it("ends one signal when the face moves to another", () => {
    const t = new SignalTracker(100);
    t.update("signal_06", 0);
    t.update("signal_06", 150);
    expect(t.update("signal_07", 400)).toEqual({ signal: "signal_06", durationMs: 400 });
    t.update("signal_07", 600);
    expect(t.holding?.signal).toBe("signal_07");
  });
});
