// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { GENERALA_COURSE } from "./course";

describe("generala's course", () => {
  it("holds together", () => {
    expect(courseProblems(GENERALA_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = GENERALA_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 1, 12, null],
      [1, 2, 45, null],
      [1, 0, 100],
    ]);
  });

  it("practises against a fácil bot with hints", () => {
    const { body } = GENERALA_COURSE.levels[0].practice as TablePractice;
    expect(body({ name: "Ana", character: null })).toMatchObject({
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
