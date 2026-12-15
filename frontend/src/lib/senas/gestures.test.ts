import { describe, expect, it } from "vitest";
import {
  boundGestures,
  CONFOUNDERS,
  CONFOUNDER_MS,
  GESTURE_MS,
  NEUTRAL_MS,
  OFFICIAL,
  recordingScript,
  senaFor,
} from "./gestures";

describe("recordingScript", () => {
  it("asks for each gesture after a neutral face, each rep in its own order, then confounders", () => {
    const s = recordingScript(["sena_01", "sena_05", "ceno"], { reps: 2 });
    const rep = (r: number) => s.filter((x) => x.rep === r && x.ms === GESTURE_MS);
    expect(
      rep(0)
        .map((x) => x.target)
        .sort(),
    ).toEqual(["ceno", "sena_01", "sena_05"]);
    expect(
      rep(1)
        .map((x) => x.target)
        .sort(),
    ).toEqual(["ceno", "sena_01", "sena_05"]);
    s.forEach((x, i) => {
      if (x.ms === GESTURE_MS)
        expect(s[i - 1]).toMatchObject({ target: "neutral", ms: NEUTRAL_MS });
    });
    expect(s.filter((x) => x.ms === CONFOUNDER_MS).length).toBe(2 * CONFOUNDERS.length);
    expect(recordingScript(["sena_01"], { reps: 2 })).toEqual(
      recordingScript(["sena_01"], { reps: 2 }),
    );
  });
});

describe("bindings", () => {
  it("map a gesture back to its seña; a seña left out isn't read", () => {
    const binding = { ...OFFICIAL, sena_12: "ceno" as const };
    expect(senaFor(binding, "ceno")).toBe("sena_12");
    expect(senaFor(binding, "sena_12")).toBeNull();
    expect(boundGestures({ sena_01: "sena_01" })).toEqual(["sena_01"]);
  });
});
