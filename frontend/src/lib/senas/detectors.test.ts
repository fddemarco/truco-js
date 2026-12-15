import { describe, expect, it } from "vitest";
import { activations, baselineOf, Pipeline, strongest } from "./detectors";
import { features } from "./features";
import { OFFICIAL, RELIABLE, type Binding } from "./gestures";
import { syntheticSession } from "./synthetic";

const all = Object.values(OFFICIAL);
const read = (b: Record<string, number>) => strongest(activations("blendshapes", b, null, all));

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
    expect(strongest(activations("blendshapes", { jawOpen: 0.4 }, null, ["sena_06"]))).toBeNull();
    expect(strongest(activations("blendshapes", { cheekPuff: 0.6 }, null, ["cachetes"]))).toBe(
      "cachetes",
    );
  });
});

describe("geometry detector (v1)", () => {
  const s = syntheticSession({ gestures: ["sena_12", "sena_05"] });
  const labelled = s.frames.flatMap((fr) => {
    // Leave out the 700 ms the face takes to settle.
    const seg = s.shown.find((x) => fr.t >= x.from + 700 && fr.t < x.to);
    return seg ? [{ f: features(fr, s.view)!, label: seg.target }] : [];
  });
  const neutral = baselineOf(labelled.filter((x) => x.label === "neutral").map((x) => x.f));
  const mean = (label: string, g: "sena_05" | "sena_12") => {
    const xs = labelled.filter((x) => x.label === label);
    return (
      xs.reduce((n, x) => n + (activations("geometry", x.f, neutral, [g])[g] ?? 0), 0) / xs.length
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
    expect(activations("geometry", f, null, ["sena_12"]).sena_12).toBe(0);
  });
});

describe("Pipeline", () => {
  it("reads an alternative gesture as the seña it is bound to", () => {
    const s = syntheticSession({ gestures: ["cachetes"] });
    const pipe = new Pipeline("blendshapes", { binding: { sena_05: "cachetes" }, view: s.view });
    const made = s.frames.flatMap((f) => pipe.push(f).made ?? []);
    expect(made.map((m) => [m.sena, m.gesture])).toEqual([["sena_05", "cachetes"]]);
    expect(made[0].durationMs).toBeGreaterThan(2000);
  });

  it("learns the player's neutral face as it goes, then reads the nose", () => {
    const s = syntheticSession({ gestures: ["sena_12"] });
    const binding: Binding = { sena_12: "sena_12" };
    for (const x of RELIABLE) binding[x] = OFFICIAL[x];
    const pipe = new Pipeline("geometry", { binding, view: s.view, smooth: 0.5 });
    const made = s.frames.flatMap((f) => pipe.push(f).made ?? []);
    // (Talking at the end opens the mouth: seña 07.)
    expect(made[0].sena).toBe("sena_12");
  });
});
