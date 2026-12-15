// @vitest-environment node
import { describe, expect, it } from "vitest";
import { decodeTrace, encodeTrace, labelAt, SETTLE_MS } from "./trace";
import { syntheticTrace } from "./synthetic";

describe("traces", () => {
  it("survive gzip with landmarks to 1/20000 and crops exact", async () => {
    const trace = syntheticTrace({ gestures: ["sena_01"], reps: 1 });
    trace.frames[0].mouth = new Uint8Array([1, 2, 3, 250]);
    trace.frames[0].nose = new Uint8Array([9, 8]);
    const back = await decodeTrace(await encodeTrace(trace));
    expect(back.frames.length).toBe(trace.frames.length);
    expect(back.segments).toEqual(trace.segments);
    const [a, b] = [trace.frames[5], back.frames[5]];
    expect(b.t).toBe(Math.round(a.t));
    expect(b.bs!.browInnerUp).toBeCloseTo(a.bs!.browInnerUp, 3);
    for (let i = 0; i < a.lm!.length; i += 97) expect(b.lm![i]).toBeCloseTo(a.lm![i], 4);
    expect(Array.from(back.frames[0].mouth!)).toEqual([1, 2, 3, 250]);
    expect(Array.from(back.frames[0].nose!)).toEqual([9, 8]);
  });

  it("read plain JSON too, and refuse unknown versions", async () => {
    const json = new TextEncoder().encode(
      JSON.stringify({
        version: 1,
        blendshapes: ["a"],
        segments: [],
        frames: [{ t: 1, bs: [0.5] }],
      }),
    );
    expect((await decodeTrace(json)).frames[0].bs).toEqual({ a: 0.5 });
    const v9 = new TextEncoder().encode(JSON.stringify({ version: 9 }));
    await expect(decodeTrace(v9)).rejects.toThrow("version");
  });

  it("label a frame with its prompt, leaving out the player catching up", () => {
    const segments = [{ target: "neutral" as const, rep: 0, from: 0, to: 2000 }];
    expect(labelAt({ segments }, 100)).toBeNull();
    expect(labelAt({ segments }, SETTLE_MS + 1)?.target).toBe("neutral");
    expect(labelAt({ segments }, 1900)).toBeNull();
  });
});
