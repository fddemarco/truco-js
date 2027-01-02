// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cards, type TablePractice } from "$lib/learn/course";
import { courseProblems } from "$lib/learn/check";
import { CHINCHON_COURSE } from "./course";
import { arrange, cutScore, cutWith, isChinchon, isRun, isMeld, isGroup, total } from "./rules";

describe("chinchón rules for the lessons", () => {
  it("knows escaleras (C5.2, C1.2)", () => {
    expect(isRun(cards("4c 5c 6c"))).toBe(true);
    expect(isRun(cards("4c 5e 6c"))).toBe(false);
    expect(isRun(cards("12o 1o 2o"))).toBe(false);
    expect(isRun(cards("3b J1 5b"))).toBe(true);
    expect(isRun(cards("11b 12b J1"))).toBe(true); // the joker goes below
    expect(isRun(cards("10b 11b 12b J1 1b"))).toBe(false);
    expect(isRun(cards("J1 J2 7o"))).toBe(false);
    expect(isRun(cards("3o 3o 4o"))).toBe(false);
    expect(isRun(cards("3o 4o"))).toBe(false);
  });

  it("knows groups, a joker at most (C5.3, C5.4)", () => {
    expect(isGroup(cards("5o 5c 5e 5b"))).toBe(true);
    expect(isGroup(cards("5o 5c J1"))).toBe(true);
    expect(isGroup(cards("5o J2 J1"))).toBe(false);
    expect(isGroup(cards("5o 5c 6e"))).toBe(false);
    expect(isGroup(cards("5o 5c 5e 5b J1"))).toBe(false);
    expect(isMeld(cards("6o 7o 9e"))).toBe(false);
  });

  it("arranges a hand to leave the fewest points (C6.2)", () => {
    expect(arrange(cards("4o 5o 6o 6c 6e 1b 3c")).points).toBe(13);
    const laid = arrange(cards("J1 7o 8o 2c 2e 11b 1e"));
    expect(laid.melds).toEqual([cards("J1 7o 8o")]);
    expect(total(laid.loose)).toBe(16);
    expect(arrange(cards("J1 2o 9c")).points).toBe(31); // a loose joker counts 20
  });

  it("cuts with 5 or less loose, never with a joker (C6.1, C7.2, C7.3)", () => {
    const hand = cards("2o 3o 4o 7c 7e 7b 1e 12b");
    expect(cutWith(hand, hand[7])?.points).toBe(1);
    expect(cutWith(hand, hand[6])).toBeNull();
    expect(cutWith(hand, cards("12b")[0])).toBeNull(); // not this hand's card
    const joker = cards("J1 2o 3o 4o 7c 7e 7b 1e");
    expect(cutWith(joker, joker[0])).toBeNull();
    const full = cards("5o 6o 7o 8o 2c 2e 2b 12e");
    expect(cutScore(cutWith(full, full[7])!)).toBe(-10);
    expect(isChinchon(cards("1c 2c 3c 4c 5c 6c 7c"))).toBe(true);
    expect(isChinchon(cards("1c 2c 3c J1 5c 6c 7c"))).toBe(false);
  });
});

describe("chinchón course", () => {
  it("holds together", () => {
    expect(courseProblems(CHINCHON_COURSE)).toEqual([]);
    expect(CHINCHON_COURSE.levels.map((x) => x.id)).toEqual(["melds", "cut", "draw-discard"]);
  });

  it("has the answers its explanations give", () => {
    const answers = CHINCHON_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 0, null, 0, 2, 13],
      [null, 0, 1, null, 0, -10],
      [null, 0, 0, 1, 0, null],
    ]);
  });

  it("practises against an easy bot", () => {
    const body = (CHINCHON_COURSE.levels[0].practice as TablePractice).body({
      name: "Ana",
      character: null,
    });
    expect(body).toMatchObject({
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "easy" },
      ],
    });
  });
});
