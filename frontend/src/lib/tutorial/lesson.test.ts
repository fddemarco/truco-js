// @vitest-environment node
import { describe, expect, it } from "vitest";
import { expected, isRight, optionsFor } from "./lesson";
import { EVERY_LEVEL, LEVELS, TIERS, type Step } from "./levels";
import { card, rank } from "./truco";

describe("lesson steps", () => {
  const questions = EVERY_LEVEL.flatMap((level) =>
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

  it("is a path: the tiers in order, on cards that climb in truco value", () => {
    const order = EVERY_LEVEL.map((level) => TIERS.indexOf(level.tier));
    expect(order).toEqual([...order].sort());
    for (const tier of TIERS) expect(EVERY_LEVEL.some((level) => level.tier === tier)).toBe(true);
    // The seminar comes after the last card: its classes have none.
    const codes = LEVELS.flatMap((level) => level.card ?? []);
    for (const level of EVERY_LEVEL) expect(!level.card).toBe(level.tier === "seminar");
    expect(new Set(codes).size).toBe(codes.length);
    const ranks = codes.map((code) => rank(card(code)));
    expect(ranks).toEqual([...ranks].sort((x, y) => x - y));
    expect(ranks[0]).toBe(rank(card("4c")));
    // The champion's levels are the top three bravas.
    const champion = LEVELS.filter((level) => level.tier === "champion");
    expect(champion.map((level) => level.card)).toEqual(["7e", "1b", "1e"]);
  });

  it("covers 1 v 1 and 3 v 3, with a practice game for each level", () => {
    expect(new Set(EVERY_LEVEL.map((l) => l.id)).size).toBe(EVERY_LEVEL.length);
    expect(LEVELS.some((l) => l.practice.format === "pica_pica")).toBe(true);
    expect(LEVELS.some((l) => l.practice.format !== "pica_pica")).toBe(true);
  });
});
