// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  cardSizeOf,
  parseCardScale,
  playedCardSize,
  spreadNudge,
  type FeltRoom,
} from "./playedCards";

const rem = 16;
// One against one on a computer: a wide felt, short for two stacks one above the other.
const duel: FeltRoom = {
  width: 569,
  height: 308,
  cols: 1,
  min: 36,
  max: 162,
  fill: 0.83,
  rem,
  deck: 80,
};
// Three against three on a computer: narrower columns, and the deck's corner in the height.
const fullTable: FeltRoom = {
  width: 967,
  height: 271,
  cols: 3,
  min: 36,
  max: 162,
  fill: 0.83,
  rem,
  deck: 80,
};
// Three against three on a phone: columns too narrow for two stacks side by side, no deck.
const phone: FeltRoom = {
  width: 390,
  height: 278,
  cols: 3,
  min: 32,
  max: 65,
  fill: 0.71,
  rem,
  deck: 0,
};

describe("played card size", () => {
  it("moves the stacks apart sideways when that makes room for bigger cards", () => {
    const { card, shift } = playedCardSize(duel, 1);
    // 83% of what fits, one stack and the deck in the height: (308 - 16 - 80 - 8) / 1.78
    expect(card).toBeCloseTo((0.83 * 204) / 1.78);
    expect(shift).toBeCloseTo(0.72 * card);
  });

  it("never grows past the felt: both stacks in a column's width, one and the deck in its height", () => {
    for (const room of [duel, fullTable, { ...duel, width: 300 }]) {
      const { card } = playedCardSize(room, 1);
      expect(card * 2.85).toBeLessThanOrEqual(room.width / room.cols + 1e-9);
      expect(card * 1.78).toBeLessThanOrEqual(room.height - 16 - 80 - 8 + 1e-9);
    }
  });

  it("keeps the stacks one above the other on narrow columns", () => {
    const { card, shift } = playedCardSize(phone, 1);
    expect(card).toBeCloseTo((0.71 * (278 - 16)) / 3.45);
    expect(shift).toBe(0);
  });

  it("stops at the device's biggest card", () => {
    expect(playedCardSize({ ...phone, height: 600 }, 1).card).toBe(65);
  });

  it("leaves the same margin over, between and under the stacks", () => {
    const { card, margin } = playedCardSize(phone, 1);
    expect(margin).toBeGreaterThan(0);
    expect(3 * margin + 3.45 * card).toBeCloseTo(278 - 16);
    const apart = playedCardSize(duel, 1);
    expect(3 * apart.margin + 1.78 * apart.card + 80 + 8).toBeCloseTo(308 - 16);
  });

  it("shrinks by the player's scale, one above the other again once they fit", () => {
    const full = playedCardSize(duel, 1).card;
    const half = playedCardSize(duel, 0.5);
    expect(half.card).toBeCloseTo(full / 2);
    expect(half.shift).toBe(0);
  });

  it("never goes under the smallest card, nor before the felt is measured", () => {
    expect(playedCardSize({ ...phone, height: 60 }, 1).card).toBe(32);
    expect(playedCardSize({ ...fullTable, width: 0, height: 0 }, 1)).toEqual({
      card: 36,
      shift: 0,
      margin: 0,
    });
  });
});

describe("a stack spread out to be read", () => {
  it("stays put while every card fits inside the felt", () => {
    expect(spreadNudge(200, 60, 3, 400)).toBe(0);
  });

  it("moves in from the edge it would cross, on either side", () => {
    // three 60 px cards, 1.07 apart: 188.4 px wide, 94.2 each side
    expect(spreadNudge(50, 60, 3, 400)).toBeCloseTo(44.2);
    expect(spreadNudge(350, 60, 3, 400)).toBeCloseTo(-44.2);
  });
});

describe("card scale setting", () => {
  it("keeps a stored scale on a 5% step between 50% and 100%", () => {
    expect(parseCardScale(0.75)).toBe(0.75);
    expect(parseCardScale(0.83)).toBe(0.85);
    expect(parseCardScale(0.2)).toBe(0.5);
    expect(parseCardScale("big")).toBe(1);
    expect(parseCardScale(undefined)).toBe(1);
  });

  it("reads a scale from when 100% was the smallest size as the biggest", () => {
    expect(parseCardScale(1.5)).toBe(1);
    expect(parseCardScale(2)).toBe(1);
  });

  it("names the preset a scale is, if any", () => {
    expect(cardSizeOf(0.5)).toBe("small");
    expect(cardSizeOf(0.75)).toBe("normal");
    expect(cardSizeOf(1)).toBe("big");
    expect(cardSizeOf(0.6)).toBeNull();
  });
});
