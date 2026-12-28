// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { BACKGAMMON_COURSE } from "./course";

describe("backgammon's course", () => {
  it("holds together", () => {
    expect(courseProblems(BACKGAMMON_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = BACKGAMMON_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, null, 8, 1, 4],
      [null, 1, 21, 2],
      [null, 2, 1, null],
    ]);
  });

  it("practises one partida against a fácil bot with hints", () => {
    const { body } = BACKGAMMON_COURSE.levels[0].practice as TablePractice;
    expect(body({ name: "Ana", character: null })).toMatchObject({
      target: 1,
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
