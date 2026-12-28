// @vitest-environment node
import { describe, expect, it } from "vitest";
import shared from "./hands.json";
import { cards, compare, kindOf, oddsNeeded, outs } from "./hands";

describe("what a hand is worth", () => {
  it("is what the engine says, from the lowest to the highest (H8)", () => {
    for (const [i, { kind, hands }] of shared.entries()) {
      for (const hand of hands) {
        expect(kindOf(cards(hand)), hand).toBe(kind);
        expect(compare(cards(hand), cards(hands[0])), hand).toBe(0);
        const below = shared[i - 1]?.hands[0];
        if (below) expect(compare(cards(hand), cards(below)), hand).toBeGreaterThan(0);
      }
    }
  });

  it("counts the cards that complete one", () => {
    expect(outs(cards("As 7s Ks 9s 2h 3d"), "color")).toHaveLength(9);
    expect(outs(cards("8s 9h 10d Jc 2h 3d"), "escalera")).toHaveLength(8);
  });

  it("says how often a call must win", () => {
    expect(oddsNeeded(50, 150)).toBe(25);
  });

  it("refuses a card that doesn't exist", () => {
    expect(() => cards("1s")).not.toThrow();
    expect(() => cards("14s")).toThrow();
    expect(() => cards("Ax")).toThrow();
  });
});
