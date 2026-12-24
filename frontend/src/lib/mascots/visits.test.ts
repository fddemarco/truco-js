import { describe, expect, it } from "vitest";
import {
  catVisit,
  dogVisit,
  hurried,
  laneOf,
  mascotOf,
  OUT,
  tapped,
  walks,
  type Mood,
  type Step,
} from "./visits";

const moods = (steps: Step[]) => steps.map((s) => s.mood);
const at = (steps: Step[], mood: Mood) => {
  const i = steps.findIndex((s) => s.mood === mood);
  return [steps[i], steps.slice(i + 1)] as const;
};
const leavesAtTheEnd = (steps: Step[]) => {
  const last = steps.at(-1)!;
  return walks(last) && last.to === OUT;
};

describe("the visits", () => {
  it("brings Nocturna by night and Pochoclo by day", () => {
    expect([mascotOf(true), mascotOf(false)]).toEqual(["cat", "dog"]);
  });

  it("has her bring the game's box once: the next time it is already there", () => {
    const first = catVisit(false);
    expect(moods(first).slice(0, 3)).toEqual(["walk", "setdown", "gaze"]);
    expect(first.map((s) => !!s.box)).toEqual([true, true, ...first.slice(2).map(() => false)]);
    expect(first[2].leaves).toBe("box");
    expect(catVisit(true).some((s) => s.box)).toBe(false);
    expect(moods(first)).toEqual(expect.arrayContaining(["gaze", "eat", "sleep"]));
  });

  it("has him play, wait for you, and leave sad when you never came", () => {
    expect(moods(dogVisit("rope"))).toEqual(["wait", "rope", "wait", "sad", "sad"]);
  });

  it("ends every visit out of sight", () => {
    for (const v of [catVisit(true), catVisit(false), dogVisit("play")])
      expect(leavesAtTheEnd(v)).toBe(true);
  });
});

describe("a tap", () => {
  it("wakes one of her eyes, then puts the light out, then shows her teeth", () => {
    const [asleep, rest] = at(catVisit(true), "sleep");
    const seen = [0, 1, 2, 3].map((n) => moods(tapped("cat", asleep, rest, n)!));
    expect(seen[0].slice(0, 2)).toEqual(["peek", "sleep"]);
    expect(seen[1]).toContain("shadow");
    expect(seen[2][0]).toBe("fangs");
    expect(seen[3]).toEqual(seen[0]);
    // Then she goes on with what was left of her visit.
    for (const s of seen) expect(s.slice(-rest.length)).toEqual(moods(rest));
  });

  it("at dinner gets a cold look, and she eats on", () => {
    const [eating, rest] = at(catVisit(true), "eat");
    expect(moods(tapped("cat", eating, rest, 0)!).slice(0, 2)).toEqual(["glare", "eat"]);
  });

  it("changes nothing while she walks or already answers one", () => {
    const [walking, rest] = at(catVisit(true), "walk");
    expect(tapped("cat", walking, rest, 0)).toBeNull();
    const [fangs, after] = at(tapped("cat", catVisit(true)[1], [], 2)!, "fangs");
    expect(tapped("cat", fangs, after, 3)).toBeNull();
  });

  it("makes him happy at any moment, even leaving, once a visit", () => {
    for (const mood of ["play", "wait", "sad"] as const) {
      const steps = tapped("dog", ...at(dogVisit("play"), mood), 0)!;
      expect(moods(steps)).toEqual(["happy", "happy"]);
      expect(steps[1].leaves).toBe("corn");
      expect(leavesAtTheEnd(steps)).toBe(true);
      expect(tapped("dog", steps[0], [steps[1]], 1)).toBeNull();
    }
  });
});

describe("leaving for the other one", () => {
  it("takes the box along when she still has it", () => {
    const steps = hurried("cat", catVisit(false)[0]);
    expect(leavesAtTheEnd(steps)).toBe(true);
    expect(steps[0].box).toBe(true);
    expect(hurried("dog", dogVisit("play")[1])[0].box).toBeUndefined();
  });
});

describe("laneOf", () => {
  it("fits between the scoreboard and the words under it, a little past it at most", () => {
    for (const [right, top, bottom, felt] of [
      [272, 498, 716, 505], // 1366 x 768, one against one
      [272, 490, 716, 321], // three against three
      [316, 510, 848, 427], // 1600 x 900
    ]) {
      const { width, feet } = laneOf({ right, top, bottom, felt });
      expect(width * 1.31).toBeLessThanOrEqual(right * 1.1 + 0.001);
      expect(width * 1.31).toBeLessThan(felt);
      expect(feet).toBeLessThan(bottom);
      expect(feet - width * 0.62).toBeGreaterThanOrEqual(top - 0.001);
      expect(width).toBeGreaterThan(180);
    }
  });

  it("never gets too small to be seen, whatever room there is", () => {
    expect(laneOf({ right: 260, top: 700, bottom: 716, felt: 321 }).width).toBe(140);
  });
});
