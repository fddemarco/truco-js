// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  acceptValue,
  allHands,
  bluffBreakEven,
  breakEven,
  cards,
  DECK,
  ENVIDO_CHAINS,
  envidoPoints,
  isTopCard,
  handWinner,
  pAnyDealt,
  pHandHas,
  pHandHasAtLeast,
  matchChance,
  pTallyAtLeast,
  roundWinner,
  scoreBreakEven,
  singBreakEven,
  singValue,
  tally,
  tallyDistribution,
  trucoPoints,
  type RoundResult,
} from "./truco";

describe("rondaWinner (7.2, 7.3, 7.6)", () => {
  const play = (team: 0 | 1, code: string) => ({ team, card: cards(code)[0] });
  it("follows Annex A, not the number", () => {
    expect(roundWinner([play(0, "7c"), play(1, "12o")])).toBe(1);
    expect(roundWinner([play(0, "1e"), play(1, "1b")])).toBe(0);
    expect(roundWinner([play(0, "7o"), play(1, "7e")])).toBe(1);
  });
  it("is tie when rivals tie and the team's when teammates do", () => {
    expect(roundWinner([play(0, "1o"), play(1, "1c")])).toBe("tie");
    expect(roundWinner([play(0, "3o"), play(1, "2e"), play(0, "3b")])).toBe(0);
  });
});

describe("handWinner: the ties table (7.6)", () => {
  const cases: [RoundResult[], 0 | 1, 0 | 1 | null][] = [
    [["tie", 1], 0, 1],
    [["tie", "tie", 0], 1, 0],
    [["tie", "tie", "tie"], 1, 1],
    [[0, "tie"], 1, 0],
    [[0, 1, "tie"], 1, 0],
    [[0, 1, 1], 0, 1],
    [[0, 0], 1, 0],
    [[0, 1], 0, null],
    [["tie"], 0, null],
  ];
  it.each(cases)("%j with hand %i → %s", (rounds, opener, winner) => {
    expect(handWinner(rounds, opener)).toBe(winner);
  });
});

describe("tally (11.1)", () => {
  it.each([
    ["7e 6e 3b", 33],
    ["12o 5o 1c", 25],
    ["11b 10b 4e", 20],
    ["7c 5b 2o", 7],
    ["3o 6o 2o", 29],
    ["12e 11c 10o", 0],
  ])("%s → %i", (hand, value) => expect(tally(cards(hand))).toBe(value));

  it("ranges over 0–7 and 20–33", () => {
    const values = new Set(allHands().map(tally));
    expect([...values].every((v) => (v >= 0 && v <= 7) || (v >= 20 && v <= 33))).toBe(true);
  });
});

describe("envidoPoints (Anexo B, 11.9)", () => {
  it("matches the B.2 table without falta", () => {
    expect(envidoPoints(["envido"], true)).toBe(2);
    expect(envidoPoints(["envido"], false)).toBe(1);
    expect(envidoPoints(["real_envido"], true)).toBe(3);
    expect(envidoPoints(["envido", "envido"], true)).toBe(4);
    expect(envidoPoints(["envido", "real_envido"], false)).toBe(2);
    expect(envidoPoints(["envido", "envido", "real_envido"], true)).toBe(7);
    expect(envidoPoints(["envido", "envido", "real_envido"], false)).toBe(4);
  });
  it("pays the chain before the falta when it isn't accepted (B.2)", () => {
    const noAccepted = ENVIDO_CHAINS.filter((c) => c.at(-1) === "falta_envido").map((c) =>
      envidoPoints(c, false),
    );
    expect(noAccepted).toEqual([1, 2, 3, 4, 5, 7]);
  });
  it("makes an accepted falta decide the match in the lower half, else what the leader lacks", () => {
    expect(envidoPoints(["falta_envido"], true, [9, 12])).toBe(21);
    expect(envidoPoints(["falta_envido"], true, [22, 18])).toBe(8);
    expect(envidoPoints(["falta_envido"], true, [10, 20])).toBe(10);
  });
});

describe("trucoPoints (12.2)", () => {
  it("pays the previous level when not accepted", () => {
    expect(trucoPoints(null, true)).toBe(1);
    expect([trucoPoints("truco", true), trucoPoints("truco", false)]).toEqual([2, 1]);
    expect([trucoPoints("retruco", true), trucoPoints("retruco", false)]).toEqual([3, 2]);
    expect([trucoPoints("vale_cuatro", true), trucoPoints("vale_cuatro", false)]).toEqual([4, 3]);
  });
});

describe("statistics", () => {
  it("counts the 40-card deck and its 9,880 hands", () => {
    expect(DECK).toHaveLength(40);
    expect(allHands()).toHaveLength(9880);
  });
  it("gives a distribution that sums to one", () => {
    const dist = tallyDistribution();
    expect([...dist.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(pTallyAtLeast(dist, 0)).toBeCloseTo(1, 10);
    // 33 needs the 7 and 6 of one suit: 4 suits × 38 third cards.
    expect(pTallyAtLeast(dist, 33)).toBeCloseTo((4 * 38) / 9880, 10);
  });
  it("matches the closed forms for dealt cards", () => {
    expect(pAnyDealt(1, 3)).toBeCloseTo(3 / 40, 10);
    expect(pHandHas(isTopCard)).toBeCloseTo(1 - 7140 / 9880, 10);
    expect(pAnyDealt(1, 18)).toBeCloseTo(18 / 40, 10);
    expect(pHandHasAtLeast(isTopCard, 1)).toBeCloseTo(pHandHas(isTopCard), 10);
    // Two top cards: C(4,2)·36 + C(4,3) hands; all three: C(4,3).
    expect(pHandHasAtLeast(isTopCard, 2)).toBeCloseTo((6 * 36 + 4) / 9880, 10);
    expect(pHandHasAtLeast(isTopCard, 3)).toBeCloseTo(4 / 9880, 10);
  });
  it("finds the break-even chances", () => {
    expect(breakEven(2, 1)).toBe(0.25);
    expect(breakEven(3, 1)).toBeCloseTo(1 / 3);
    expect(breakEven(4, 3)).toBe(0.125);
    expect(bluffBreakEven(2, 1, 1)).toBeCloseTo(1 / 3);
    expect(bluffBreakEven(3, 2, 2)).toBeCloseTo(1 / 5);
  });
});

describe("the charts' curves", () => {
  it("joins both break-evens in the sing-or-stay-quiet frontier", () => {
    for (const [q, n, b] of [
      [2, 1, 1],
      [3, 2, 2],
      [4, 3, 3],
    ]) {
      // Someone who always accepts: sing as the favourite. Past the bluff's bar: with anything.
      expect(singBreakEven(0, q, n, b)).toBeCloseTo(0.5, 12);
      const bluff = bluffBreakEven(q, n, b);
      expect(singBreakEven(bluff - 1e-9, q, n, b)).toBeCloseTo(0, 6);
      expect(singBreakEven(bluff, q, n, b)).toBe(0);
      // On the frontier, singing is worth the same as staying quiet.
      const p = singBreakEven(bluff / 2, q, n, b);
      expect(singValue(bluff / 2, p, q, n)).toBeCloseTo(acceptValue(p, b), 12);
    }
    expect(singBreakEven(0.25, 2, 1, 1)).toBeCloseTo(0.25, 12);
  });

  it("knows the chance of the match from any score", () => {
    expect(matchChance(12, 12)).toBeCloseTo(0.5, 12);
    expect(matchChance(30, 12)).toBe(1);
    expect(matchChance(12, 31)).toBe(0);
    expect(matchChance(20, 9) + matchChance(9, 20)).toBeCloseTo(1, 12);
    for (let mine = 0; mine < 30; mine++)
      expect(matchChance(mine + 1, 15)).toBeGreaterThan(matchChance(mine, 15));
  });

  it("asks for nothing when refusing already loses, and for the points' bar at the start", () => {
    expect(scoreBreakEven(20, 29, 2, 1)).toBe(0);
    expect(scoreBreakEven(20, 28, 3, 2)).toBe(0);
    expect(scoreBreakEven(0, 0, 2, 1)).toBeCloseTo(breakEven(2, 1), 2);
    expect(scoreBreakEven(5, 27, 2, 1)).toBeLessThan(scoreBreakEven(28, 10, 2, 1));
  });
});
