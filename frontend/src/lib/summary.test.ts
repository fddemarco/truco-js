// @vitest-environment node
import { describe, expect, it } from "vitest";
import { luck, luckMedal, signed, teamSummary, type Summary } from "./summary";

function player(changes: Partial<Summary>): Summary {
  const hand = { value: 10, hand_no: 1, cards: [] };
  return {
    strength: 18,
    best_hand: hand,
    best_tally: hand,
    rounds: 1,
    envidos: 1,
    truco_calls: 1,
    envido_calls: 1,
    bluffs: 1,
    quieros: 1,
    no_quieros: 1,
    decks: 1,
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
      player({ strength: 20, rounds: 4, best_hand: { value: 30, hand_no: 5, cards: [] } }),
      player({ strength: 17, rounds: 2, best_tally: { value: 33, hand_no: 2, cards: [] } }),
    ]);
    expect(team.strength).toBe(18.5);
    expect([team.best_hand.value, team.best_tally.value]).toEqual([30, 33]);
    expect([team.rounds, team.decks, team.points]).toEqual([6, 2, 10]);
  });

  it("has no points if they weren't counted for someone", () => {
    expect(teamSummary([player({}), player({ points: null })]).points).toBeNull();
  });

  it("keeps the earliest of two hands worth the same", () => {
    const at = (hand_no: number) => player({ best_hand: { value: 30, hand_no, cards: [] } });
    expect(teamSummary([at(7), at(3), at(9)]).best_hand.hand_no).toBe(3);
  });
});
