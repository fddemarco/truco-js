import { describe, expect, it } from "vitest";
import { cardSizeOf, parseCardScale, playedCardSize, type FeltRoom } from "./playedCards";

const rem = 16;
// One against one on a computer: a wide felt, short for two stacks one above the other.
const duel: FeltRoom = { width: 750, height: 342, cols: 1, fit: true, min: 56, rem, mazo: 84 };
// Three against three: narrow columns, cards 3.5rem at the table's own size (less on a short
// window, down to 2.25rem).
const redonda: FeltRoom = { width: 1170, height: 342, cols: 3, fit: false, min: 36, rem, mazo: 84 };

describe("played card size", () => {
  it("keeps the table's own size at the smallest setting", () => {
    // as big as two stacks fit one above the other: (342 - 28) / 3.5
    expect(playedCardSize(duel, 1)).toEqual({ card: (342 - 28) / 3.5, shift: 0 });
    expect(playedCardSize(redonda, 1)).toEqual({ card: 56, shift: 0 });
  });

  it("grows by the scale while the stacks still fit one above the other", () => {
    expect(playedCardSize(redonda, 1.5)).toEqual({ card: 84, shift: 0 });
  });

  it("moves the stacks apart sideways once they no longer fit one above the other", () => {
    const small = playedCardSize(duel, 1).card;
    const { card, shift } = playedCardSize(duel, 1.25);
    expect(card).toBeCloseTo(small * 1.25);
    expect(shift).toBeCloseTo(0.8 * card);
  });

  it("never grows past the felt: one stack and the mazo in the height, both in the width", () => {
    const { card } = playedCardSize(duel, 2);
    expect(card * 1.8).toBeLessThanOrEqual(342 - 28 - 84 - 8 + 1e-9);
    const narrow = playedCardSize({ ...duel, width: 300 }, 2);
    expect(narrow.card * 3.1).toBeLessThanOrEqual(300 + 1e-9);
  });

  it("shrinks a full table's cards on a short felt, so two stacks still fit, down to the smallest", () => {
    // (225 - 28) / 3.5 = 56.3: room for the table's own size
    expect(playedCardSize({ ...redonda, height: 225 }, 1).card).toBe(56);
    // (182 - 28) / 3.5 = 44
    expect(playedCardSize({ ...redonda, height: 182 }, 1).card).toBeCloseTo(44);
    expect(playedCardSize({ ...redonda, height: 120 }, 2).card).toBe(36);
  });

  it("is the table's own size before the felt is measured", () => {
    expect(playedCardSize({ ...redonda, width: 0, height: 0 }, 2)).toEqual({ card: 56, shift: 0 });
  });
});

describe("card scale setting", () => {
  it("keeps a stored scale on a 5% step between 100% and 200%", () => {
    expect(parseCardScale(1.25)).toBe(1.25);
    expect(parseCardScale(1.33)).toBe(1.35);
    expect(parseCardScale(3)).toBe(2);
    expect(parseCardScale(0.5)).toBe(1);
    expect(parseCardScale("big")).toBe(1);
    expect(parseCardScale(undefined)).toBe(1);
  });

  it("names the preset a scale is, if any", () => {
    expect(cardSizeOf(1)).toBe("small");
    expect(cardSizeOf(1.25)).toBe("normal");
    expect(cardSizeOf(1.5)).toBe("big");
    expect(cardSizeOf(1.4)).toBeNull();
  });
});
