// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { LUDO_COURSE } from "./course";

describe("ludo's course", () => {
  it("holds together", () => {
    expect(courseProblems(LUDO_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = LUDO_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 2, null, 4],
      [3, null, 2],
      [0, 0, null],
    ]);
  });

  it("practises against a fácil bot with hints", () => {
    const { body } = LUDO_COURSE.levels[0].practice as TablePractice;
    expect(body({ name: "Ana", character: null })).toMatchObject({
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
