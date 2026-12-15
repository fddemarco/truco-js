// @vitest-environment node
import { describe, expect, it } from "vitest";
import { auc, evaluate, resultTable, testBinding } from "./evaluate";
import { syntheticTrace } from "./synthetic";

describe("auc", () => {
  it("is 1 when positives score above negatives, 0.5 when they can't be told apart", () => {
    expect(auc([2, 3], [0, 1])).toBe(1);
    expect(auc([1, 1], [1, 1])).toBe(0.5);
    expect(auc([], [1])).toBeNaN();
  });
});

describe("testBinding", () => {
  it("tests a candidate with the reliable señas", () => {
    expect(testBinding("ceno").sena_12).toBe("ceno");
    expect(testBinding("ceno").sena_05).toBeUndefined();
    expect(testBinding("sena_05").sena_05).toBe("sena_05");
    expect(testBinding("sena_05").sena_01).toBe("sena_01");
  });
});

describe("evaluate", () => {
  const trace = syntheticTrace({ gestures: ["sena_12", "sena_07", "ceno"], strength: 0.8 });

  it("counts hits, false alarms and where they happened", () => {
    const r = evaluate([trace], { kind: "blendshapes", calibrated: false });
    const by = Object.fromEntries(r.results.map((g) => [g.gesture, g]));
    // Two reps, so two prompts each. v0 misses the weak nose wrinkle.
    expect(by.sena_12.prompts).toBe(2);
    expect(by.sena_12.hits).toBe(0);
    expect(by.ceno.hits).toBe(2);
    expect(by.ceno.falseAlarms).toBe(0);
    // Talking opens the mouth: false alarms of seña 07.
    const talk = evaluate([syntheticTrace({ gestures: ["sena_07"] })], {
      kind: "blendshapes",
      calibrated: false,
    });
    expect(talk.results[0].alarmsIn.hablar).toBeGreaterThan(0);
    expect(resultTable(r)).toContain("| sena_12 | 0/2 (0%)");
  });

  it("fits on one repetition and tests on the other", () => {
    const r = evaluate([trace], { kind: "learned", calibrated: true, candidates: ["sena_12"] });
    expect(r.inSample).toBe(false);
    expect(r.results.map((g) => g.gesture)).toEqual(["sena_12"]);
    expect(r.results[0].hits).toBe(2);
    expect(r.results[0].auc).toBeGreaterThan(0.95);
  });
});
