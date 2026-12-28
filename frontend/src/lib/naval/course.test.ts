// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { NAVAL_COURSE } from "./course";

describe("batalla naval's course", () => {
  it("holds together", () => {
    expect(courseProblems(NAVAL_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = NAVAL_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 1, null, 3],
      [null, 1, 17],
      [1, 10, 1, null],
    ]);
  });

  it("practises against a fácil bot with hints", () => {
    const { body } = NAVAL_COURSE.levels[0].practice as TablePractice;
    expect(body({ name: "Ana", character: null })).toMatchObject({
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
