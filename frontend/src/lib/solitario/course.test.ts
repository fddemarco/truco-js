// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cards } from "$lib/learn/course";
import { courseProblems } from "$lib/learn/check";
import { idOf, SOLITARIO_COURSE } from "./course";
import { deal, face } from "./game";

/** The cards of each choice's right option, by level. */
const right = SOLITARIO_COURSE.levels.map((level) =>
  level.steps.flatMap((s) => (s.kind === "choice" ? (s.options[s.answer].cards ?? []) : [])),
);

describe("solitario course", () => {
  it("holds together", () => expect(courseProblems(SOLITARIO_COURSE)).toEqual([]));

  it("answers by the rules", () => {
    expect(right).toEqual([cards("6c 7e 12c"), cards("4o 4c"), []]);
  });

  it("reads the lessons' cards as the game's", () => {
    for (const c of cards("1e 7b 10o 12c")) expect(face(idOf(c), 40)).toEqual(c);
  });

  it("says how many cards start face down", () => {
    const hidden = deal({ deck: 40, draw: 1 }, 1).columns.reduce((n, c) => n + c.down, 0);
    const text = JSON.stringify(SOLITARIO_COURSE.levels[2].steps[0]);
    expect(text).toContain(`${hidden} cartas tapadas`);
  });
});
