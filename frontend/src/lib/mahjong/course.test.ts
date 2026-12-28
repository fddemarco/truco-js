// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import { MAHJONG_COURSE, opens, smallBoard } from "./course";

describe("mahjong's course", () => {
  it("holds together", () => {
    expect(courseProblems(MAHJONG_COURSE)).toEqual([]);
  });

  it("asks what the rules answer", () => {
    const answers = MAHJONG_COURSE.levels.map((l) =>
      l.steps.flatMap((s) => (s.kind === "info" ? [] : [s.answer])),
    );
    // The middle tile, the one on top, four free; the flowers, the seasons, the one on top.
    expect(answers).toEqual([
      [1, 2, 4],
      [0, 1, 1],
    ]);
  });

  it("counts the pairs a move leaves", () => {
    const board = smallBoard([
      ["dr", 0, 0, 0],
      ["b1", 4, 0, 0],
      ["dr", 4, 0, 1],
      ["b1", 8, 0, 0],
    ]);
    expect(opens(board, [0, 2])).toBe(1);
  });
});
