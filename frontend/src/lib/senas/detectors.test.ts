import { describe, expect, it } from "vitest";
import { activations, baselineOf, fit, Pipeline, strongest, type DetectorState } from "./detectors";
import { OFFICIAL, RELIABLE, type Binding } from "./gestures";
import { syntheticTrace } from "./synthetic";
import { labelAt } from "./trace";
import { features } from "./features";

const v0: DetectorState = { kind: "blendshapes" };
const all = Object.values(OFFICIAL);
const read = (b: Record<string, number>, state = v0) => strongest(activations(state, b, null, all));

describe("blendshapes detector (v0)", () => {
  it("reads a right wink but not a blink (C.2, seña 02)", () => {
    expect(read({ eyeBlinkRight: 0.9, eyeBlinkLeft: 0.1 })).toBe("sena_02");
    expect(read({ eyeBlinkRight: 0.9, eyeBlinkLeft: 0.9 })).toBeNull();
  });

  it("tells a pucker from an open mouth (06 vs 07)", () => {
    expect(read({ mouthPucker: 0.8, jawOpen: 0.2 })).toBe("sena_06");
    expect(read({ jawOpen: 0.4 })).toBe("sena_07");
  });

  it("reads only the gestures it is given", () => {
    expect(strongest(activations(v0, { jawOpen: 0.4 }, null, ["sena_06"]))).toBeNull();
    expect(strongest(activations(v0, { cheekPuff: 0.6 }, null, ["cachetes"]))).toBe("cachetes");
  });
});

describe("geometry detector (v1)", () => {
  const trace = syntheticTrace({ gestures: ["sena_12", "sena_05"], reps: 1 });
  const labelled = trace.frames.flatMap((fr) => {
    const seg = labelAt(trace, fr.t);
    return seg ? [{ f: features(fr, trace.view)!, label: seg.target }] : [];
  });
  const neutral = baselineOf(labelled.filter((x) => x.label === "neutral").map((x) => x.f));
  const mean = (label: string, g: "sena_05" | "sena_12") => {
    const xs = labelled.filter((x) => x.label === label);
    return (
      xs.reduce((s, x) => s + (activations({ kind: "geometry" }, x.f, neutral, [g])[g] ?? 0), 0) /
      xs.length
    );
  };

  it("reads a wrinkled nose the sneer scores barely show (C.2, seña 12)", () => {
    expect(mean("sena_12", "sena_12")).toBeGreaterThan(1);
    expect(mean("neutral", "sena_12")).toBeLessThan(0.5);
    // v0 misses it.
    const xs = labelled.filter((x) => x.label === "sena_12");
    expect(xs.filter((x) => read(x.f) === "sena_12").length).toBe(0);
  });

  it("reads a bitten lower lip (C.2, seña 05)", () => {
    expect(mean("sena_05", "sena_05")).toBeGreaterThan(1);
    expect(mean("neutral", "sena_05")).toBeLessThan(0.5);
  });

  it("stays at zero without a neutral face to compare with", () => {
    const f = labelled.find((x) => x.label === "sena_12")!.f;
    expect(activations({ kind: "geometry" }, f, null, ["sena_12"]).sena_12).toBe(0);
  });
});

describe("fit", () => {
  const trace = syntheticTrace({ gestures: ["sena_12", "sena_06"], reps: 1, strength: 0.6 });
  const labelled = trace.frames.flatMap((fr) => {
    const seg = labelAt(trace, fr.t);
    return seg ? [{ f: features(fr, trace.view)!, label: seg.target }] : [];
  });

  it("puts a signal detector's threshold between the neutral face and the gesture", () => {
    const state = fit("blendshapes", labelled, ["sena_12", "sena_06"]);
    const th = state.thresholds!.sena_12!;
    expect(th.base).toBeLessThan(0.1);
    expect(th.at).toBeGreaterThan(th.base);
    expect(th.at).toBeLessThan(0.35); // below the default: the player's nose moves little
  });

  it("trains the learned detector to tell the gestures from everything else", () => {
    const state = fit("learned", labelled, ["sena_12", "sena_06"]);
    expect(state.model!.classes).toEqual(["sena_12", "sena_06", "none"]);
    const hits = (label: string) =>
      labelled
        .filter((x) => x.label === label)
        .map((x) => strongest(activations(state, x.f, null, ["sena_12", "sena_06"])));
    expect(hits("sena_12").filter((g) => g === "sena_12").length).toBeGreaterThan(
      hits("sena_12").length * 0.9,
    );
    expect(hits("neutral").filter((g) => g !== null).length).toBeLessThan(
      hits("neutral").length * 0.05,
    );
  });
});

describe("Pipeline", () => {
  it("reads an alternative gesture as the seña it is bound to", () => {
    const trace = syntheticTrace({ gestures: ["cachetes"], reps: 1 });
    const binding: Binding = { sena_05: "cachetes" };
    const pipe = new Pipeline(v0, { binding, view: trace.view });
    const made = trace.frames.flatMap((f) => pipe.push(f).made ?? []);
    expect(made.map((m) => [m.sena, m.gesture])).toEqual([["sena_05", "cachetes"]]);
    expect(made[0].durationMs).toBeGreaterThan(2000);
  });

  it("learns a rolling neutral face when uncalibrated", () => {
    const trace = syntheticTrace({ gestures: ["sena_12"], reps: 1 });
    const binding: Binding = { sena_12: "sena_12" };
    for (const s of RELIABLE) binding[s] = OFFICIAL[s];
    const pipe = new Pipeline({ kind: "geometry" }, { binding, view: trace.view, smooth: 0.5 });
    const made = trace.frames.flatMap((f) => pipe.push(f).made ?? []);
    expect(made.map((m) => m.sena)).toContain("sena_12");
  });
});
