// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cardLabel, tallyCards, trucoRank } from "./cards";

describe("cardLabel", () => {
  it("names cards in the player's language", () => {
    expect(cardLabel(1, "sword", "es")).toBe("1 de espadas");
    expect(cardLabel(12, "cup", "es")).toBe("12 de copas");
    expect(cardLabel(12, "cup", "en")).toBe("12 of cups");
  });
});

describe("tallyCards", () => {
  const made = (...hand: [number, string][]) =>
    tallyCards(hand.map(([number, suit]) => ({ number, suit }))).map((c) => c.number);

  it("are the two of a suit, a figure too, or the highest alone (11.1)", () => {
    expect(made([3, "coin"], [6, "cup"], [7, "cup"])).toEqual([7, 6]);
    expect(made([7, "coin"], [12, "cup"], [4, "cup"])).toEqual([4, 12]);
    expect(made([12, "coin"], [5, "cup"], [6, "club"])).toEqual([6]);
  });

  it("are the best two with three of a suit", () => {
    expect(made([2, "coin"], [7, "coin"], [5, "coin"])).toEqual([7, 5]);
  });
});

describe("trucoRank", () => {
  it("follows the truco hierarchy (Annex A)", () => {
    expect(trucoRank(1, "sword")).toBe(14);
    expect(trucoRank(7, "coin")).toBeGreaterThan(trucoRank(3, "cup"));
    expect(trucoRank(1, "cup")).toBe(trucoRank(1, "coin"));
    expect(trucoRank(7, "cup")).toBeLessThan(trucoRank(10, "club"));
    expect(trucoRank(4, "sword")).toBe(1);
  });
});
