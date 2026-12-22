import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import { BOLITA_COURSE } from "./course";

describe("the cup game's course", () => {
  it("holds together", () => {
    expect(courseProblems(BOLITA_COURSE)).toEqual([]);
  });

  it("asks what the rules answer", () => {
    const answers = BOLITA_COURSE.levels.map((level) =>
      level.steps.flatMap((s) => (s.kind === "info" ? [] : [s.answer])),
    );
    // The middle place, two swaps; the sixth ball.
    expect(answers).toEqual([[1, 2], [1]]);
  });
});
