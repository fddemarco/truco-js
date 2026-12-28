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
  isBrava,
  manoWinner,
  pAnyDealt,
  pHandHas,
  pHandHasAtLeast,
  partidoChance,
  pTantoAtLeast,
  rondaWinner,
  scoreBreakEven,
  singBreakEven,
  singValue,
  tanto,
  tantoDistribution,
  trucoPoints,
  type RondaResult,
} from "./truco";

describe("rondaWinner (7.2, 7.3, 7.6)", () => {
  const play = (team: 0 | 1, code: string) => ({ team, card: cards(code)[0] });
  it("follows Anexo A, not the number", () => {
    expect(rondaWinner([play(0, "7c"), play(1, "12o")])).toBe(1);
    expect(rondaWinner([play(0, "1e"), play(1, "1b")])).toBe(0);
    expect(rondaWinner([play(0, "7o"), play(1, "7e")])).toBe(1);
  });
  it("is parda when rivals tie and the team's when teammates do", () => {
    expect(rondaWinner([play(0, "1o"), play(1, "1c")])).toBe("parda");
    expect(rondaWinner([play(0, "3o"), play(1, "2e"), play(0, "3b")])).toBe(0);
  });
});

describe("manoWinner: the pardas table (7.6)", () => {
  const cases: [RondaResult[], 0 | 1, 0 | 1 | null][] = [
    [["parda", 1], 0, 1],
    [["parda", "parda", 0], 1, 0],
    [["parda", "parda", "parda"], 1, 1],
    [[0, "parda"], 1, 0],
    [[0, 1, "parda"], 1, 0],
    [[0, 1, 1], 0, 1],
    [[0, 0], 1, 0],
    [[0, 1], 0, null],
    [["parda"], 0, null],
  ];
  it.each(cases)("%j with mano %i → %s", (rondas, mano, winner) => {
    expect(manoWinner(rondas, mano)).toBe(winner);
  });
});

describe("tanto (11.1)", () => {
  it.each([
    ["7e 6e 3b", 33],
    ["12o 5o 1c", 25],
    ["11b 10b 4e", 20],
    ["7c 5b 2o", 7],
    ["3o 6o 2o", 29],
    ["12e 11c 10o", 0],
  ])("%s → %i", (hand, value) => expect(tanto(cards(hand))).toBe(value));

  it("ranges over 0–7 and 20–33", () => {
    const values = new Set(allHands().map(tanto));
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
  it("pays the chain before the falta when it isn't querido (B.2)", () => {
    const noQuerido = ENVIDO_CHAINS.filter((c) => c.at(-1) === "falta_envido").map((c) =>
      envidoPoints(c, false),
    );
    expect(noQuerido).toEqual([1, 2, 3, 4, 5, 7]);
  });
  it("makes a querida falta decide the partido in malas, else what the leader lacks", () => {
    expect(envidoPoints(["falta_envido"], true, [9, 12])).toBe(21);
    expect(envidoPoints(["falta_envido"], true, [22, 18])).toBe(8);
    expect(envidoPoints(["falta_envido"], true, [10, 20])).toBe(10);
  });
});

describe("trucoPoints (12.2)", () => {
  it("pays the previous level when not querido", () => {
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
    const dist = tantoDistribution();
    expect([...dist.values()].reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
    expect(pTantoAtLeast(dist, 0)).toBeCloseTo(1, 10);
    // 33 needs the 7 and 6 of one suit: 4 suits × 38 third cards.
    expect(pTantoAtLeast(dist, 33)).toBeCloseTo((4 * 38) / 9880, 10);
  });
  it("matches the closed forms for dealt cards", () => {
    expect(pAnyDealt(1, 3)).toBeCloseTo(3 / 40, 10);
    expect(pHandHas(isBrava)).toBeCloseTo(1 - 7140 / 9880, 10);
    expect(pAnyDealt(1, 18)).toBeCloseTo(18 / 40, 10);
    expect(pHandHasAtLeast(isBrava, 1)).toBeCloseTo(pHandHas(isBrava), 10);
    // Two bravas: C(4,2)·36 + C(4,3) hands; all three: C(4,3).
    expect(pHandHasAtLeast(isBrava, 2)).toBeCloseTo((6 * 36 + 4) / 9880, 10);
    expect(pHandHasAtLeast(isBrava, 3)).toBeCloseTo(4 / 9880, 10);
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

  it("knows the chance of the partido from any score", () => {
    expect(partidoChance(12, 12)).toBeCloseTo(0.5, 12);
    expect(partidoChance(30, 12)).toBe(1);
    expect(partidoChance(12, 31)).toBe(0);
    expect(partidoChance(20, 9) + partidoChance(9, 20)).toBeCloseTo(1, 12);
    for (let mine = 0; mine < 30; mine++)
      expect(partidoChance(mine + 1, 15)).toBeGreaterThan(partidoChance(mine, 15));
  });

  it("asks for nothing when refusing already loses, and for the points' bar at the start", () => {
    expect(scoreBreakEven(20, 29, 2, 1)).toBe(0);
    expect(scoreBreakEven(20, 28, 3, 2)).toBe(0);
    expect(scoreBreakEven(0, 0, 2, 1)).toBeCloseTo(breakEven(2, 1), 2);
    expect(scoreBreakEven(5, 27, 2, 1)).toBeLessThan(scoreBreakEven(28, 10, 2, 1));
  });
});
