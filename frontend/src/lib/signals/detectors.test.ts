// @vitest-environment node
import { describe, expect, it } from "vitest";
import { activations, baselineOf, Pipeline, strongest } from "./detectors";
import { features } from "./features";
import { OFFICIAL, RELIABLE, type Binding } from "./gestures";
import { syntheticSession } from "./synthetic";

const all = Object.values(OFFICIAL);
const read = (b: Record<string, number>) => strongest(activations("blendshapes", b, null, all));

describe("blendshapes detector (v0)", () => {
  it("reads a right wink but not a blink (C.2, signal 02)", () => {
    expect(read({ eyeBlinkRight: 0.9, eyeBlinkLeft: 0.1 })).toBe("signal_02");
    expect(read({ eyeBlinkRight: 0.9, eyeBlinkLeft: 0.9 })).toBeNull();
  });

  it("tells a pucker from an open mouth (06 vs 07)", () => {
    expect(read({ mouthPucker: 0.8, jawOpen: 0.2 })).toBe("signal_06");
    expect(read({ jawOpen: 0.4 })).toBe("signal_07");
  });

  it("reads only the gestures it is given", () => {
    expect(strongest(activations("blendshapes", { jawOpen: 0.4 }, null, ["signal_06"]))).toBeNull();
    expect(
      strongest(
        activations("blendshapes", { mouthPressLeft: 0.6, mouthPressRight: 0.6 }, null, [
          "pressed_lips",
        ]),
      ),
    ).toBe("pressed_lips");
  });
});

describe("geometry detector (v1)", () => {
  const s = syntheticSession({ gestures: ["signal_12", "signal_05"] });
  const labelled = s.frames.flatMap((fr) => {
    // Leave out the 700 ms the face takes to settle.
    const seg = s.shown.find((x) => fr.t >= x.from + 700 && fr.t < x.to);
    return seg ? [{ f: features(fr, s.view)!, label: seg.target }] : [];
  });
  const neutral = baselineOf(labelled.filter((x) => x.label === "neutral").map((x) => x.f));
  const mean = (label: string, g: "signal_05" | "signal_12") => {
    const xs = labelled.filter((x) => x.label === label);
    return (
      xs.reduce((n, x) => n + (activations("geometry", x.f, neutral, [g])[g] ?? 0), 0) / xs.length
    );
  };

  it("reads a wrinkled nose the sneer scores barely show (C.2, signal 12)", () => {
    expect(mean("signal_12", "signal_12")).toBeGreaterThan(1);
    expect(mean("neutral", "signal_12")).toBeLessThan(0.5);
    // v0 misses it.
    const xs = labelled.filter((x) => x.label === "signal_12");
    expect(xs.filter((x) => read(x.f) === "signal_12").length).toBe(0);
  });

  it("reads a bitten lower lip (C.2, signal 05)", () => {
    expect(mean("signal_05", "signal_05")).toBeGreaterThan(1);
    expect(mean("neutral", "signal_05")).toBeLessThan(0.5);
  });

  it("stays at zero without a neutral face to compare with", () => {
    const f = labelled.find((x) => x.label === "signal_12")!.f;
    expect(activations("geometry", f, null, ["signal_12"]).signal_12).toBe(0);
  });
});

describe("Pipeline", () => {
  it("reads an alternative gesture as the signal it is bound to", () => {
    const s = syntheticSession({ gestures: ["pressed_lips"] });
    const pipe = new Pipeline("blendshapes", {
      binding: { signal_05: "pressed_lips" },
      view: s.view,
    });
    const made = s.frames.flatMap((f) => pipe.push(f).made ?? []);
    expect(made.map((m) => [m.signal, m.gesture])).toEqual([["signal_05", "pressed_lips"]]);
    expect(made[0].durationMs).toBeGreaterThan(2000);
  });

  it("learns the player's neutral face as it goes, then reads the nose", () => {
    const s = syntheticSession({ gestures: ["signal_12"] });
    const binding: Binding = { signal_12: "signal_12" };
    for (const x of RELIABLE) binding[x] = OFFICIAL[x];
    const pipe = new Pipeline("geometry", { binding, view: s.view, smooth: 0.5 });
    const made = s.frames.flatMap((f) => pipe.push(f).made ?? []);
    // (Talking at the end opens the mouth: signal 07.)
    expect(made[0].signal).toBe("signal_12");
  });
});

describe("resting detector (v2)", () => {
  const all = Object.values(OFFICIAL);
  const pipeline = (kind: "geometry" | "resting") =>
    new Pipeline(kind, { binding: OFFICIAL, view: { w: 1, h: 1 } });
  /** 15 frames a second of `face`, from `t` for `ms`. */
  function feed(pipe: Pipeline, face: Record<string, number> | null, t: number, ms: number) {
    const made = [];
    for (let at = t; at < t + ms; at += 1000 / 15) made.push(pipe.pushFeatures(face, at).made);
    return made.flatMap((m) => m?.signal ?? []);
  }

  it("measures every gesture from the player's own resting face", () => {
    // A face that rests with a crooked mouth and its brows up.
    const rest = { mouthLeft: 0.25, browInnerUp: 0.4, browOuterUpLeft: 0.4, browOuterUpRight: 0.4 };
    const base = baselineOf([rest]);
    const act = (f: Record<string, number>) => activations("resting", f, base, all);
    expect(Math.max(...Object.values(act(rest)))).toBe(0);
    expect(strongest(act({ ...rest, mouthLeft: 0.6 }))).toBe("signal_04");
    // From fixed limits, the same mouth is a signal with nearly no movement.
    const small = { ...rest, mouthLeft: 0.32 };
    expect(strongest(activations("geometry", small, base, all))).toBe("signal_04");
    expect(strongest(act(small))).toBeNull();
  });

  it("learns a resting face that looks like a signal", () => {
    const rest = { jawOpen: 0.3 };
    const pipe = pipeline("resting");
    feed(pipe, rest, 0, 2500);
    expect(feed(pipe, rest, 2500, 3000)).toEqual([]);
    expect(pipe.pushFeatures(rest, 5600).holding).toBeNull();
    // Before, it was held for ever.
    const before = pipeline("geometry");
    feed(before, rest, 0, 5500);
    expect(before.pushFeatures(rest, 5600).holding).toBe("signal_07");
  });

  it("keeps a signal through a reading that misses it", () => {
    const wink = { eyeBlinkRight: 0.9 };
    const run = (kind: "geometry" | "resting") => {
      const pipe = pipeline(kind);
      return [
        ...feed(pipe, {}, 0, 3000),
        ...feed(pipe, wink, 3000, 600),
        ...feed(pipe, null, 3600, 60),
        ...feed(pipe, wink, 3667, 600),
        ...feed(pipe, {}, 4300, 1000),
      ];
    };
    expect(run("geometry")).toEqual(["signal_02", "signal_02"]);
    expect(run("resting")).toEqual(["signal_02"]);
  });

  it("doesn't take a syllable for an open mouth", () => {
    const run = (kind: "geometry" | "resting") => {
      const pipe = pipeline(kind);
      feed(pipe, {}, 0, 3000);
      return [0, 1, 2, 3].flatMap((i) => [
        ...feed(pipe, { jawOpen: 0.4 }, 3000 + i * 600, 270),
        ...feed(pipe, {}, 3270 + i * 600, 330),
      ]);
    };
    expect(run("geometry")).toHaveLength(4);
    expect(run("resting")).toEqual([]);
  });
});
