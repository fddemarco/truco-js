// @vitest-environment node
import { describe, expect, it } from "vitest";
import shared from "./made.json";
import { BOXES, GAMES, NUMBERS, numberOf, points, SERVED } from "./rules";
import type { Box } from "./types";

const N = [1, 2, 3, 4, 5, 6];
const rolls = N.flatMap((a) =>
  N.flatMap((b) => N.flatMap((c) => N.flatMap((d) => N.map((e) => [a, b, c, d, e])))),
);

describe("what the dice are worth", () => {
  it("is what the engine says, for every roll", () => {
    const made = shared.made as Record<string, string[]>;
    const worth = shared.worth as Record<string, number>;
    expect(shared.served).toBe(SERVED);
    for (const dice of rolls) {
      const games = made[[...dice].sort().join("")] ?? [];
      const mine = GAMES.map((box) => points(box, dice, { generala: true }));
      expect(mine).toEqual(GAMES.map((box) => (games.includes(box) ? worth[box] : 0)));
    }
  });

  it("adds up a number's own dice (G4.1), never more for being served", () => {
    expect(NUMBERS.map((box) => points(box, [4, 1, 4, 4, 3], { served: true }))).toEqual([
      1, 0, 3, 12, 0, 0,
    ]);
    expect(BOXES.map(numberOf)).toEqual([1, 2, 3, 4, 5, 6, null, null, null, null, null]);
  });

  it("is five more served (G5.1), and no doble without the generala (G4.6)", () => {
    const at = (box: Box, dice: number[], how = {}) => points(box, dice, how);
    expect(at("full", [2, 2, 3, 3, 3], { served: true })).toBe(35);
    expect(at("double", [2, 2, 2, 2, 2])).toBe(0);
    expect(at("double", [2, 2, 2, 2, 2], { generala: true })).toBe(100);
  });
});
