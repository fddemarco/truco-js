import { describe, expect, it } from "vitest";
import { expected, isRight, optionsFor } from "./lesson";
import { LEVELS, type Step } from "./levels";

describe("lesson steps", () => {
  const questions = LEVELS.flatMap((level) =>
    level.steps.map((step, i) => [`${level.id} #${i + 1} (${step.kind})`, step] as const),
  ).filter(([, step]) => step.kind !== "info");

  it.each(questions)("%s has an answer among its options", (_, step) => {
    const answer = expected(step);
    expect(answer).not.toBeNull();
    const options = optionsFor(step);
    if (options.length) expect(options.map((o) => o.id)).toContain(answer);
    else expect(Number.isInteger(Number(answer))).toBe(true);
  });

  it("checks a ronda with the card hierarchy", () => {
    const step: Step = {
      kind: "ronda",
      plays: [
        ["you", "7c"],
        ["rival", "12o"],
      ],
      explain: { es: "", en: "" },
    };
    expect(expected(step)).toBe("12o");
    expect(optionsFor(step).map((o) => o.id)).toEqual(["7c", "12o", "parda"]);
  });

  it("asks teams, not cards, at a table of six", () => {
    const step = LEVELS.find((l) => l.id === "equipos")!.steps.find(
      (s) => s.kind === "ronda" && s.plays.length === 6,
    )!;
    expect(optionsFor(step).map((o) => o.id)).toEqual(["0", "1", "parda"]);
    expect(expected(step)).toBe("0");
  });

  it("accepts a typed tanto with spaces around it", () => {
    const step: Step = { kind: "tanto", hand: "7e 6e 3b" };
    expect(isRight(step, " 33 ")).toBe(true);
    expect(isRight(step, "32")).toBe(false);
  });

  it("is a tree: tiers in order, every level after the levels it requires", () => {
    const order = ["basic", "intermediate", "advanced"];
    LEVELS.forEach((level, i) => {
      for (const id of level.requires) {
        const before = LEVELS.findIndex((l) => l.id === id);
        expect(before, `${level.id} requires ${id}`).toBeGreaterThanOrEqual(0);
        expect(before).toBeLessThan(i);
        expect(order.indexOf(LEVELS[before].tier)).toBeLessThanOrEqual(order.indexOf(level.tier));
      }
    });
    for (const tier of order) expect(LEVELS.some((l) => l.tier === tier)).toBe(true);
    expect(LEVELS.filter((l) => !l.requires.length).map((l) => l.id)).toEqual(["cartas"]);
  });

  it("covers 1 v 1 and 3 v 3, with a practice game for each level", () => {
    expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
    expect(LEVELS.some((l) => l.practice.format === "pica_pica")).toBe(true);
    expect(LEVELS.some((l) => l.practice.format !== "pica_pica")).toBe(true);
  });
});
