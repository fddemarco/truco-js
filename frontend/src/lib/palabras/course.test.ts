import { afterEach, describe, expect, it } from "vitest";
import { i18n } from "$lib/i18n.svelte";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { count, type Placed } from "./board";
import { PALABRAS_COURSE } from "./course";

afterEach(() => (i18n.locale = "es"));

describe("the word game's course", () => {
  it("holds together", () => {
    expect(courseProblems(PALABRAS_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = PALABRAS_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 1, null, 2, null],
      [null, 6, 7, 10, 56],
      [null, 4, null, 3, null, 5],
    ]);
  });

  it("counts the same with either language's tiles", () => {
    for (const step of PALABRAS_COURSE.levels.flatMap((x) => x.steps)) {
      const { rows, placed } = (step.figure?.props ?? {}) as { rows?: string[]; placed?: Placed[] };
      if (rows && placed) expect(count(rows, placed, "en")).toEqual(count(rows, placed, "es"));
    }
  });

  it("practises against a fácil bot with hints, in the app's language", () => {
    const { body } = PALABRAS_COURSE.levels[0].practice as TablePractice;
    const me = { name: "Ana", character: null };
    expect(body(me)).toMatchObject({ assisted: true, lengua: "es" });
    expect(body(me).seats[0]).toMatchObject({ kind: "human", name: "Ana" });
    expect(body(me).seats.slice(1)).toEqual([{ kind: "bot", level: "facil" }]);
    i18n.locale = "en";
    expect(body(me)).toMatchObject({ lengua: "en" });
  });
});
