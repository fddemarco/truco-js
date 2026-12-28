// @vitest-environment node
import { describe, expect, it } from "vitest";
import { cardName, tantoCards, trucoRank } from "./cards";

describe("cardName", () => {
  it("names cards in Spanish", () => {
    expect(cardName(1, "espada")).toBe("1 de espadas");
    expect(cardName(12, "copa")).toBe("12 de copas");
  });
});

describe("tantoCards", () => {
  const made = (...hand: [number, string][]) =>
    tantoCards(hand.map(([number, suit]) => ({ number, suit }))).map((c) => c.number);

  it("are the two of a suit, a figure too, or the highest alone (11.1)", () => {
    expect(made([3, "oro"], [6, "copa"], [7, "copa"])).toEqual([7, 6]);
    expect(made([7, "oro"], [12, "copa"], [4, "copa"])).toEqual([4, 12]);
    expect(made([12, "oro"], [5, "copa"], [6, "basto"])).toEqual([6]);
  });

  it("are the best two with three of a suit", () => {
    expect(made([2, "oro"], [7, "oro"], [5, "oro"])).toEqual([7, 5]);
  });
});

describe("trucoRank", () => {
  it("follows the truco hierarchy (Anexo A)", () => {
    expect(trucoRank(1, "espada")).toBe(14);
    expect(trucoRank(7, "oro")).toBeGreaterThan(trucoRank(3, "copa"));
    expect(trucoRank(1, "copa")).toBe(trucoRank(1, "oro"));
    expect(trucoRank(7, "copa")).toBeLessThan(trucoRank(10, "basto"));
    expect(trucoRank(4, "espada")).toBe(1);
  });
});
