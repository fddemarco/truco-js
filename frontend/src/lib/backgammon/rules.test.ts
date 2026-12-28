// @vitest-environment node
import { describe, expect, it } from "vitest";
import { after, BAR, legal, pips, reach, side, START, toPlay, worthOf } from "./rules";
import shared from "./turns.json";

const OPENING = { mine: START, theirs: START };
const FAR = side({ 1: 2 });

describe("backgammon's moves", () => {
  it("are the engine's, on boards of whole partidas", () => {
    const counts = (text: string) => [...text].map((n) => parseInt(n, 16));
    for (const turn of shared.turns) {
      const [mine, theirs, dice, ...starts] = turn.split(" ");
      const at = { mine: counts(mine), theirs: counts(theirs) };
      expect(legal(at, toPlay(counts(dice))).map((m) => `${m.start}-${m.die}`)).toEqual(starts);
    }
  });

  it("send a checker alone to the bar (B4.1)", () => {
    const at = { mine: side({ 10: 1 }), theirs: side({ 18: 1, 1: 14 }) };
    const left = after(at, { start: 10, die: 3 });
    expect(left.mine[7]).toBe(1);
    expect(left.theirs[BAR]).toBe(1);
  });

  it("take one checker as far as the dice go (B3.2)", () => {
    // From 24 with a 6 and a 5: the 5 alone lands on a point the rival holds.
    expect([...reach(OPENING, [6, 5], 24)]).toEqual([
      [18, [{ start: 24, die: 6 }]],
      [
        13,
        [
          { start: 24, die: 6 },
          { start: 18, die: 5 },
        ],
      ],
    ]);
    expect([...reach(OPENING, [3, 3, 3, 3], 13).keys()]).toEqual([10, 7, 4]);
    expect([...reach({ mine: side({ 4: 1, 2: 1 }), theirs: FAR }, [6, 1], 4).keys()]).toEqual([
      0, 3,
    ]);
  });

  it("choose the way that hits, when two dice get to the same place", () => {
    const at = { mine: side({ 10: 1, 1: 14 }), theirs: side({ 17: 1, 1: 14 }) };
    // 10 to 5 through 8 (the 2 first) or through 7 (the 3): the rival is alone on 8.
    expect(reach(at, [2, 3], 10).get(5)?.[0]).toEqual({ start: 10, die: 2 });
  });
});

describe("the count", () => {
  it("is 167 at the start, and what the loser left on the board (B6)", () => {
    expect(pips(START)).toBe(167);
    expect(worthOf(side({ 1: 14 }))).toBe(1);
    expect(worthOf(side({ 18: 1, 6: 14 }))).toBe(2);
    expect(worthOf(side({ 19: 1, 6: 14 }))).toBe(3);
  });
});
