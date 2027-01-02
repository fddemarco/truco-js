// @vitest-environment node
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { perform } from "../../scripts/music/perform";
import type { Song } from "../../scripts/music/score";
import { along, chord, pitch, voicing } from "../../scripts/music/theory";
import { ALL_SONGS } from "./songs";

const scores = import.meta.glob<Record<string, Song>>("../../scripts/music/scores/*.ts", {
  eager: true,
  import: "default",
});

describe("the games' scores", () => {
  const songs = Object.entries(scores).flatMap(([path, all]) => {
    const game = /(\w+)\.ts$/.exec(path)![1];
    return Object.entries(all).map(([name, song]) => ({ game, name, song }));
  });

  it.each(songs)("$game/$name is playable and in its game's playlist", ({ game, name, song }) => {
    // A bar that doesn't add up, or a part longer than its chords, throws.
    const { players, seconds } = perform(`${game}/${name}`, song);
    // The story's go round under its comics, and aren't in any playlist.
    const told = game === "story";
    // The curtain's two endings sound once, and it is timed to their two bars.
    const once = told && ["curtain", "finale"].includes(name);
    if (once) expect(seconds).toBeCloseTo(4, 0);
    else expect(seconds).toBeGreaterThan(told ? 30 : 60);
    expect(seconds).toBeLessThan(150);
    for (const [player, events] of Object.entries(players)) {
      const count = (type: string) => events.filter((e) => e.type === type).length;
      expect(count("on"), player).toBeGreaterThan(0);
      expect(count("off"), player).toBe(count("on")); // no note is left sounding
    }
    if (told) return expect(existsSync(`static/audio/story/${name}.ogg`)).toBe(true);
    expect(ALL_SONGS).toContainEqual(
      expect.objectContaining({ game, file: `/audio/${game}/${name}.ogg` }),
    );
  });

  it("plays a score the same way every time", () => {
    const { game, name, song } = songs[0];
    expect(perform(`${game}/${name}`, song)).toEqual(perform(`${game}/${name}`, song));
  });

  it("refuses a bar that doesn't add up", () => {
    const wrong: Song = {
      tempo: 100,
      bar: 4,
      band: { a: { plays: "piano" } },
      form: [{ chords: "C", parts: { a: "c4/4 d4 e4" } }],
    };
    expect(() => perform("x", wrong)).toThrow("bar 1 lasts 3.00, not 4");
  });
});

describe("theory", () => {
  it("reads notes and chords", () => {
    expect(pitch("c4")).toBe(60);
    expect(pitch("bb3")).toBe(58);
    expect(chord("F#m7b5")).toMatchObject({ root: 6, bass: 6, tones: [0, 3, 6, 10] });
    expect(chord("C/G").bass).toBe(7);
    expect(() => chord("H7")).toThrow();
  });

  it("moves between chords by the shortest way", () => {
    const c = voicing(chord("C"), 3, [55, 72], null);
    const f = voicing(chord("F"), 3, [55, 72], c);
    expect(f.reduce((sum, n, i) => sum + Math.abs(n - c[i]), 0)).toBeLessThanOrEqual(4);
  });

  it("finds a second voice along the key", () => {
    expect(along(pitch("e5"), -2, "C major")).toBe(pitch("c5"));
    expect(along(pitch("b4"), -2, "A harmonic")).toBe(pitch("g#4"));
  });
});
