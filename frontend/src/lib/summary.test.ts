// @vitest-environment node
import { describe, expect, it } from "vitest";
import { luck, luckMedal, signed, teamSummary, type Summary } from "./summary";

function player(changes: Partial<Summary>): Summary {
  const hand = { value: 10, mano: 1, cards: [] };
  return {
    strength: 18,
    best_hand: hand,
    best_tanto: hand,
    rondas: 1,
    envidos: 1,
    truco_cantos: 1,
    envido_cantos: 1,
    bluffs: 1,
    quieros: 1,
    no_quieros: 1,
    mazos: 1,
    points: 5,
    ...changes,
  };
}

describe("luck", () => {
  it("is the difference with the table's average, with its sign", () => {
    expect(signed(luck(19.7, 17.9))).toBe("+1.8");
    expect(signed(luck(16.7, 17.9))).toBe("−1.2");
    expect(signed(luck(17.88, 17.9))).toBe("0");
  });

  it("is neither good nor bad up to 0.3 away from the table's", () => {
    expect([-0.4, -0.3, 0, 0.3, 0.4].map(luckMedal)).toEqual([
      "unluckiest",
      "even_luck",
      "even_luck",
      "even_luck",
      "luckiest",
    ]);
  });
});

describe("teamSummary", () => {
  it("takes the best hands, the average strength and the sum of the rest", () => {
    const team = teamSummary([
      player({ strength: 20, rondas: 4, best_hand: { value: 30, mano: 5, cards: [] } }),
      player({ strength: 17, rondas: 2, best_tanto: { value: 33, mano: 2, cards: [] } }),
    ]);
    expect(team.strength).toBe(18.5);
    expect([team.best_hand.value, team.best_tanto.value]).toEqual([30, 33]);
    expect([team.rondas, team.mazos, team.points]).toEqual([6, 2, 10]);
  });

  it("has no points if they weren't counted for someone", () => {
    expect(teamSummary([player({}), player({ points: null })]).points).toBeNull();
  });

  it("keeps the earliest of two hands worth the same", () => {
    const at = (mano: number) => player({ best_hand: { value: 30, mano, cards: [] } });
    expect(teamSummary([at(7), at(3), at(9)]).best_hand.mano).toBe(3);
  });
});
