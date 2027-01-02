// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ENGLISH_BACK,
  ENGLISH_NUMBERS,
  ENGLISH_SUITS,
  englishCardLabel,
  englishCardSrc,
  isRed,
  JOKERS,
  jokerSrc,
} from "./englishCards";

const CARDS = ENGLISH_SUITS.flatMap((suit) => ENGLISH_NUMBERS.map((number) => ({ number, suit })));

describe("the English deck", () => {
  it("has art for its 52 cards, the jokers and the back", () => {
    const srcs = [
      ...CARDS.map((c) => englishCardSrc(c.number, c.suit)),
      ...JOKERS.map(jokerSrc),
      ENGLISH_BACK,
    ];
    expect(new Set(srcs).size).toBe(55);
    expect(srcs.filter((src) => !existsSync(`static${src}`))).toEqual([]);
  });

  it("draws as many pips as each number card says", () => {
    // Every pip carries one highlight; the two corner indices have one each as well.
    for (const { number, suit } of CARDS.filter((c) => c.number <= 10)) {
      const file = `../assets/cards/english/${suit}s_${String(number).padStart(2, "0")}.svg`;
      const highlights = readFileSync(file, "utf8").match(/opacity="0\.4"/g) ?? [];
      expect(highlights.length, file).toBe(number + 2);
    }
  });

  it("names cards in the player's language, by the letter in their corner", () => {
    expect(englishCardLabel(1, "spade", "es")).toBe("A de picas");
    expect(englishCardLabel(10, "heart", "es")).toBe("10 de corazones");
    expect(englishCardLabel(12, "diamond", "es")).toBe("Q de diamantes");
    expect(englishCardLabel(13, "club", "es")).toBe("K de tréboles");
    expect(englishCardLabel(13, "club", "en")).toBe("K of clubs");
  });

  it("knows the red suits", () => {
    expect(ENGLISH_SUITS.filter(isRed)).toEqual(["heart", "diamond"]);
  });
});
