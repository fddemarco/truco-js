// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { cellName } from "./cells";
import { CHECKERS_COURSE } from "./course";
import positions from "./positions.json";
import { after, cells, lawful, position, START, type Colour, type Placed } from "./rules";

describe("checkers' course", () => {
  it("holds together", () => {
    expect(courseProblems(CHECKERS_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = CHECKERS_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 0, null, 1, 3],
      [null, 9, 4, 1, 1],
      [2, null, 1, null, 1],
    ]);
  });

  it("practises against an easy bot with hints", () => {
    const { body } = CHECKERS_COURSE.levels[0].practice as TablePractice;
    expect(body({ name: "Ana", character: null })).toMatchObject({
      game: "checkers",
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "easy" },
      ],
    });
  });
});

describe("the rules the lessons use", () => {
  // The engine answers the same ones: backend/tests/checkers/test_shared.py.
  it.each(positions)("$about", ({ side, pieces, moves }) => {
    const found = lawful(position(pieces as Placed), side as Colour);
    expect(found.map((m) => m.path.map(cellName).join(" ")).sort()).toEqual([...moves].sort());
  });

  it("starts with twelve each and seven moves for white (D1.3)", () => {
    expect(START.filter((p) => p > 0)).toHaveLength(12);
    expect(START.filter((p) => p < 0)).toHaveLength(12);
    expect(lawful(START, "white")).toHaveLength(7);
  });

  it("takes away what was jumped and crowns on the last row", () => {
    const next = after(position({ w: "b6", b: "c7" }), {
      path: cells("b6 d8"),
      taken: cells("c7"),
    });
    expect(next).toEqual(position({ W: "d8" }));
  });
});
