import { describe, expect, it } from "vitest";
import { CAT_FUR, dress, HAT } from "./coats";
import { cat, dog } from "./drawing";
import {
  AT_HOME,
  catVisit,
  dogVisit,
  hurried,
  isFree,
  laneOf,
  mascotOf,
  OUT,
  tapped,
  tappedAtHome,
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
  const box = (left: number, top: number, right: number, bottom: number) => ({
    left,
    top,
    right,
    bottom,
  });
  const small = { width: 1366, height: 768 };

  it("fits between truco's scoreboard and the words under it, a little past it at most", () => {
    const score = box(12, 269, 273, 499);
    const prompt = box(12, 720, 244, 756);
    const lane = laneOf(small, [score, prompt, box(321, 12, 1333, 563)], 273 * 1.1);
    expect(lane.width * 1.31).toBeLessThanOrEqual(273 * 1.1 + 0.001);
    expect(lane.width).toBeGreaterThan(180);
    expect(lane.feet).toBeLessThan(prompt.top);
    expect(lane.feet - lane.width * 0.62).toBeGreaterThan(score.bottom);
  });

  it("stands on the window's edge when the corner is free, and never over what is taken", () => {
    const hand = box(400, 590, 960, 750);
    const lane = laneOf(small, [box(9, 179, 1357, 495), hand]);
    expect(lane.feet).toBeGreaterThan(700);
    for (const board of [221, 171, 140]) {
      const taken = [box(board, 0, 1366, 768)];
      const beside = laneOf(small, taken);
      expect(isFree(beside, taken)).toBe(true);
      expect(beside.width).toBeLessThan(board / 1.31);
    }
  });

  it("never gets too small to be seen, whatever room there is", () => {
    const lane = laneOf(small, [box(0, 0, 1366, 768)]);
    expect(lane.width).toBe(96);
    expect(lane.feet).toBeLessThan(768);
  });
});

describe("at home", () => {
  it("nobody walks away, tapped or not", () => {
    for (const who of ["cat", "dog", "carpincho"] as const) {
      expect(AT_HOME[who].some(walks)).toBe(false);
      for (const taps of [0, 1, 2]) {
        const next = tappedAtHome(who, AT_HOME[who][0], AT_HOME[who].slice(1), taps)!;
        expect(next[0]).not.toEqual(AT_HOME[who][0]);
        expect(next.some(walks)).toBe(false);
      }
    }
  });
});

describe("a coat", () => {
  it("changes only the colours it says, and leaves the drawing alone without one", () => {
    const own = dress("cat", cat(), null);
    expect(own).toBe(cat().replaceAll(HAT, ""));
    const red = dress("cat", cat(), { colours: { coat: "#c9652a" } });
    expect(red).not.toContain(CAT_FUR.coat);
    expect(red.replaceAll("#c9652a", CAT_FUR.coat)).toBe(own);
  });

  it("puts a hat on every head", () => {
    const heads = dog.split(HAT).length - 1;
    const hatted = dress("dog", dog, { hat: "<path id='hat'/>" });
    expect(heads).toBeGreaterThan(0);
    expect(hatted.split("id='hat'").length - 1).toBe(heads);
  });
});
