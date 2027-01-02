// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import { cards, type TablePractice } from "$lib/learn/course";
import { HOUSE_COURSE } from "./course";
import { gain, takes, unseen } from "./rules";

describe("steal the house's rules for the lessons", () => {
  const [seven, king] = cards("7o 12e");

  it("takes every card of a number (R4.1)", () => {
    expect(takes(seven, cards("7e 4b 7b"))).toEqual(cards("7e 7b"));
    expect(takes(king, cards("7e 4b"))).toEqual([]);
  });

  it("counts a stolen house twice: its owner loses it too (R4.2)", () => {
    expect(gain.steal(seven, cards("7c")[0], 6)).toBe(13);
    expect(gain.steal(seven, king, 6)).toBe(0);
    expect(gain.take(seven, cards("7e 7b"))).toBe(3);
    expect(gain.take(king, cards("7e"))).toBe(0);
    expect([gain.add(seven, cards("7c")[0]), gain.add(seven, king)]).toEqual([1, 0]);
  });

  it("counts what is left of a number", () => {
    expect(unseen(seven, cards("7o 7e 1c"))).toBe(2);
  });
});

describe("steal the house's course", () => {
  it("holds together", () => {
    expect(courseProblems(HOUSE_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = HOUSE_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 1, 3, null, 0, 1],
      [null, 2, 14, 1, null, 1, 20],
      [null, 0, 0, 1, 1, null],
    ]);
  });

  it("practises one on one against an easy bot, with hints", () => {
    const body = (HOUSE_COURSE.levels[0].practice as TablePractice).body({
      name: "Ana",
      character: null,
    });
    expect(body).toMatchObject({
      target: 1,
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "easy" },
      ],
    });
  });
});
