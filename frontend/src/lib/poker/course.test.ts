// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { POKER_COURSE } from "./course";

describe("poker's course", () => {
  it("holds together", () => {
    expect(courseProblems(POKER_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = POKER_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, null, 2, 2, 0, 2],
      [null, 10, 3, null, 120, 300],
      [0, null, 9, 25, 1],
    ]);
  });

  it("practises against fácil bots with hints", () => {
    const { body } = POKER_COURSE.levels[0].practice as TablePractice;
    expect(body({ name: "Ana", character: null })).toMatchObject({
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
