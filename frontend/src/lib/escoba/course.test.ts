// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cards, type TablePractice } from "$lib/learn/course";
import { courseProblems } from "$lib/learn/check";
import { ESCOBA_COURSE, handPoints } from "./course";
import { better, captures, seventy, sum, sweepable, sweeps, value } from "./rules";

describe("escoba rules for the lessons", () => {
  it("values cards toward 15 (E1.2)", () => {
    expect(cards("1o 7c 10e 11b 12o").map(value)).toEqual([1, 7, 8, 9, 10]);
    expect(sum(cards("12b 2e 3o"))).toBe(15);
  });

  it("lists what a card lifts, and sweeps (E5.2, E6.1)", () => {
    expect(captures(cards("7e")[0], cards("5o 3c 12b 2e"))).toEqual([cards("5o 3c")]);
    expect(captures(cards("2b")[0], cards("6o 4c"))).toEqual([]);
    expect(sweeps(cards("5e")[0], cards("3o 5c 2b"))).toBe(true);
    expect(sweeps(cards("7c")[0], cards("3o 5c 2b"))).toBe(false);
    expect(sweeps(cards("5e")[0], [])).toBe(false);
    expect([4, 5, 14, 15].map(sweepable)).toEqual([false, true, true, false]);
  });

  it("counts the seventy, none without every suit (E8.4)", () => {
    expect(seventy(cards("7o 6c 1e 12b 3o 2c"))).toBe(65);
    expect(seventy(cards("7o 7c 7e 6o"))).toBeNull();
    expect(better(69, 76)).toBe("rival");
    expect(better(null, 51)).toBe("rival");
    expect(better(60, 60)).toBe("nobody");
    expect(better(70, null)).toBe("you");
  });

  it("counts a hand's points, a tie scoring nothing (E8)", () => {
    const pile = { cards: 20, coins: 5, sevenOfCoins: false, seventy: 60, escobas: 0 };
    expect(handPoints({ ...pile, cards: 21, sevenOfCoins: true, escobas: 2 }, pile)).toBe(4);
    expect(handPoints(pile, pile)).toBe(0);
  });
});

describe("escoba course", () => {
  it("holds together", () => {
    expect(courseProblems(ESCOBA_COURSE)).toEqual([]);
    expect(ESCOBA_COURSE.levels.map((x) => x.id)).toEqual([
      "make-fifteen",
      "the-count",
      "with-your-head",
    ]);
  });

  it("has the answers its explanations give", () => {
    const answers = ESCOBA_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 9, 0, 0, null, 0, null, 15],
      [null, 4, null, 65, 1, 1, 1, 3],
      [null, 0, 0, 0, 1, 0, null],
    ]);
  });

  it("practises one on one against an easy bot", () => {
    const body = (ESCOBA_COURSE.levels[0].practice as TablePractice).body({
      name: "Ana",
      character: null,
    });
    expect(body).toMatchObject({
      format: "heads_up",
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "easy" },
      ],
    });
  });
});
