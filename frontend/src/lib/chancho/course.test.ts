// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cards, type TablePractice } from "$lib/learn/course";
import { courseProblems } from "$lib/learn/check";
import { CHANCHO_COURSE } from "./course";
import { collecting, deckSize, fourOf, goodPass, letterFor, lettersLeft } from "./rules";

describe("chancho va rules for the lessons", () => {
  it("counts the deck and finds four of a kind (V1.1, V5.1)", () => {
    expect(deckSize(4)).toBe(16);
    expect(fourOf(cards("2o 2c 2e 2b"))).toBe(2);
    expect(fourOf(cards("2o 2c 2e 3b"))).toBeNull();
  });

  it("passes a card of a number it holds fewest of, never the one it collects (V4.1)", () => {
    const hand = cards("6o 6c 1e 2b");
    expect(collecting(hand)).toEqual([6]);
    expect(goodPass(hand, cards("6o")[0])).toBe(false);
    expect(goodPass(hand, cards("2b")[0])).toBe(true);
    expect(goodPass(cards("1o 1c 2e 2b"), cards("1o")[0])).toBe(true); // a tie: either
  });

  it("gives the letter to who missed the deadline, else to the last (V6.2, V6.3)", () => {
    expect(letterFor([0, 800, null, null])).toEqual([2, 3]);
    expect(letterFor([0, 610, 1300, 940])).toEqual([2]);
    expect(lettersLeft(4)).toBe(3);
  });
});

describe("chancho va course", () => {
  it("holds together", () => {
    expect(courseProblems(CHANCHO_COURSE)).toEqual([]);
  });

  it("has the answers its explanations give", () => {
    const answers = CHANCHO_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 20, 1, null, 1, 1],
      [null, 3, 2, null, 3],
    ]);
  });

  it("practises against three fácil bots with hints", () => {
    const body = (CHANCHO_COURSE.levels[0].practice as TablePractice).body({
      name: "Ana",
      character: null,
    });
    expect(body).toMatchObject({ assisted: true });
    expect(body.seats[0]).toMatchObject({ kind: "human", name: "Ana" });
    expect(body.seats.slice(1)).toEqual(Array(3).fill({ kind: "bot", level: "facil" }));
  });
});
