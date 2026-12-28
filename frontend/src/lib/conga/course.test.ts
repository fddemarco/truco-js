// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cards, type TablePractice } from "$lib/learn/course";
import { courseProblems } from "$lib/learn/check";
import { CONGA_COURSE } from "./course";
import { arrange, cutWith, isConga, isEscalera, isPierna, points } from "./rules";

describe("conga rules for the lessons", () => {
  it("plays the as de oros as the comodín (K1.1, K1.3)", () => {
    expect(points(cards("1o")[0])).toBe(25);
    expect(points(cards("1c")[0])).toBe(1);
    expect(isPierna(cards("1o 4c 4e"))).toBe(true);
    expect(isEscalera(cards("1o 2c 3c"))).toBe(true);
    expect(isEscalera(cards("1o 12c"))).toBe(false);
    expect(cutWith(cards("1o 2c 3c 7e 7b 7c 1b 1e"), cards("1o")[0])).toBeNull();
  });

  it("follows the 7 with the 10 (K1.2)", () => {
    expect(isEscalera(cards("6c 7c 10c"))).toBe(true);
    expect(arrange(cards("6c 7c 10c 12e")).points).toBe(12);
  });

  it("knows a conga (K7.3)", () => {
    expect(isConga(cards("4c 5c 6c 7c 10c 11c 12c"))).toBe(true);
    expect(isConga(cards("1o 2o 3o 4o 5o 6o 7o"))).toBe(false);
  });
});

describe("conga course", () => {
  it("holds together", () => {
    expect(courseProblems(CONGA_COURSE)).toEqual([]);
    expect(CONGA_COURSE.levels.map((x) => x.id)).toEqual(["juegos", "la-mano", "cortar"]);
  });

  it("has the answers its explanations give", () => {
    const answers = CONGA_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 0, null, 0, 22],
      [null, 0, null, 0, 1],
      [null, 0, null, 1, null, -10, 0],
    ]);
  });

  it("practises against a fácil bot", () => {
    const practice = CONGA_COURSE.levels[0].practice as TablePractice;
    expect(practice.path).toBe("/api/conga");
    expect(practice.body({ name: "Ana", character: null })).toMatchObject({
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
