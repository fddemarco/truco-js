// @vitest-environment node
import { describe, expect, it } from "vitest";
import { chunkFor, MODEL_RATE } from "./vosk";

describe("chunkFor", () => {
  it("sends the recognizer about 64 ms of audio at a time, at any rate", () => {
    expect(chunkFor(MODEL_RATE)).toBe(1024);
    expect(chunkFor(48000)).toBe(2048);
    expect(chunkFor(44100)).toBe(2048);
    for (const rate of [8000, 16000, 22050, 44100, 48000, 96000]) {
      const ms = (chunkFor(rate) / rate) * 1000;
      expect(ms).toBeGreaterThan(30);
      expect(ms).toBeLessThanOrEqual(64);
    }
  });
});
