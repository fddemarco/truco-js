import { describe, expect, it } from "vitest";
import {
  activations,
  calibrate,
  mirrored,
  quantile,
  SenaTracker,
  strongest,
  threshold,
} from "./face";

const neutral = { eyeBlinkLeft: 0.05, eyeBlinkRight: 0.05, jawOpen: 0.02 };

describe("activations", () => {
  it("reads a right wink but not a blink (C.2, seña 02)", () => {
    const wink = { ...neutral, eyeBlinkRight: 0.9, eyeBlinkLeft: 0.1 };
    const blink = { ...neutral, eyeBlinkRight: 0.9, eyeBlinkLeft: 0.9 };
    expect(strongest(activations(wink))).toBe("sena_02");
    expect(strongest(activations(blink))).toBeNull();
  });

  it("swaps sides for a mirrored tracker", () => {
    const winkImageRight = { ...neutral, eyeBlinkLeft: 0.9 };
    expect(strongest(activations(winkImageRight))).toBeNull();
    expect(strongest(activations(winkImageRight, { mirror: true }))).toBe("sena_02");
    expect(mirrored({ mouthLeft: 1, jawOpen: 0.5 })).toEqual({ mouthRight: 1, jawOpen: 0.5 });
  });

  it("tells a pucker from an open mouth (06 vs 07)", () => {
    expect(strongest(activations({ mouthPucker: 0.8, jawOpen: 0.2 }))).toBe("sena_06");
    expect(strongest(activations({ jawOpen: 0.4 }))).toBe("sena_07");
  });

  it("ignores señas that are turned off", () => {
    expect(strongest(activations({ jawOpen: 0.4 }, { enabled: ["sena_06"] }))).toBeNull();
  });

  it("puts the threshold halfway to the player's own seña once calibrated", () => {
    const calibration = { neutral: { sena_12: 0.1 }, peak: { sena_12: 0.5 } };
    expect(threshold("sena_12", calibration)).toEqual({ base: 0.1, at: 0.30000000000000004 });
    const sneer = { noseSneerLeft: 0.32, noseSneerRight: 0.32 };
    expect(strongest(activations(sneer))).toBeNull();
    expect(strongest(activations(sneer, { calibration }))).toBe("sena_12");
  });

  it("keeps the default when calibration saw no difference", () => {
    const calibration = { neutral: { sena_12: 0.1 }, peak: { sena_12: 0.12 } };
    expect(threshold("sena_12", calibration).base).toBe(0);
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

describe("calibrate", () => {
  it("takes the neutral median and a high quantile of the seña", () => {
    const neutralFrames = [0.05, 0.1, 0.08].map((v) => ({ mouthPucker: v }));
    const pucker = [0.1, 0.5, 0.7, 0.72, 0.7].map((v) => ({ mouthPucker: v }));
    const cal = calibrate(neutralFrames, { sena_06: pucker });
    expect(cal.neutral.sena_06).toBe(0.08);
    expect(cal.peak.sena_06).toBe(0.7);
    expect(cal.peak.sena_01).toBeUndefined();
    expect(quantile([], 0.5)).toBe(0);
  });
});
