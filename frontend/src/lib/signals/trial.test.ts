// @vitest-environment node
import { describe, expect, it } from "vitest";
import { SIGNALS } from "$lib/avatar/avatar";
import type { Features } from "./features";
import { cues, faceShare, parseRecording, Recorder, replay, score } from "./trial";

/** A player who does as asked, 300 ms late, with a blendshape or two per signal. */
const FACES: Record<string, Features> = {
  signal_01: { browInnerUp: 0.8, browOuterUpLeft: 0.8, browOuterUpRight: 0.8 },
  signal_02: { eyeBlinkRight: 0.9 },
  signal_03: { mouthRight: 0.6 },
  signal_04: { mouthLeft: 0.6 },
  signal_05: { mouthRollLower: 0.5 },
  signal_06: { mouthPucker: 0.9 },
  signal_07: { jawOpen: 0.5 },
  signal_12: { noseSneerLeft: 0.5, noseSneerRight: 0.5 },
};
const NAMES = [...new Set(Object.values(FACES).flatMap(Object.keys))];

function session(over: Record<string, Features> = {}) {
  const script = cues();
  const rec = new Recorder(script);
  const faces = { ...FACES, ...over };
  for (let t = 0; t < script.at(-1)!.to; t += 1000 / 15) {
    const ask = script.findLast((c) => c.from + 300 <= t)?.ask ?? "rest";
    rec.push(t, { ...Object.fromEntries(NAMES.map((k) => [k, 0])), ...faces[ask] });
  }
  return rec.done();
}

describe("the camera's guided test", () => {
  it("asks for every signal three times, in about a minute and a quarter", () => {
    const script = cues();
    for (const signal of SIGNALS) expect(script.filter((c) => c.ask === signal)).toHaveLength(3);
    expect(script.at(-1)!.to).toBeLessThan(80_000);
    for (const [i, c] of script.entries()) expect(c.from).toBe(script[i - 1]?.to ?? 0);
  });

  it("counts the signals a detector gets right", () => {
    const rec = session();
    const s = score(rec.cues, replay(rec, "resting"));
    expect(s).toMatchObject({ asked: 24, caught: 24, falseTalking: 0, falseOther: 0 });
  });

  it("says which signal one was taken for, which was missed, and what talking set off", () => {
    const rec = session({ signal_03: FACES.signal_04, signal_06: {}, talk: FACES.signal_07 });
    const s = score(rec.cues, replay(rec, "resting"));
    const of = (signal: string) => s.signals.find((x) => x.signal === signal);
    expect(of("signal_03")).toMatchObject({ asked: 3, caught: 0, taken: { signal_04: 3 } });
    expect(of("signal_06")).toMatchObject({ asked: 3, caught: 0, taken: {} });
    expect(s.caught).toBe(18);
    expect(s.falseTalking).toBe(1);
  });

  it("counts a signal read while resting as false", () => {
    const script = cues();
    expect(score(script, [{ signal: "signal_02", from: 1000 }])).toMatchObject({
      caught: 0,
      falseTalking: 0,
      falseOther: 1,
    });
  });

  it("reads the same from a saved file, and refuses another one", () => {
    const rec = session();
    const again = parseRecording(JSON.stringify(rec))!;
    expect(replay(again, "geometry")).toEqual(replay(rec, "geometry"));
    for (const bad of ["", "null", "{}", '{"version":1}', JSON.stringify({ ...rec, keys: [] })])
      expect(parseRecording(bad)).toBeNull();
  });

  it("knows how much of the time there was a face", () => {
    const rec = new Recorder(cues());
    rec.push(0, { jawOpen: 0 });
    rec.push(66, null);
    expect(faceShare(rec.done())).toBe(0.5);
  });
});
