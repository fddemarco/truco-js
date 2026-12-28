// @vitest-environment node
import { describe, expect, it } from "vitest";
import { deal, type State } from "./game";
import { layoutOf, overlap } from "./layout";

const ROOMS = [
  [360, 520],
  [390, 700],
  [844, 260],
  [900, 540],
  [1366, 440],
  [1920, 920],
];

/** The longest column there can be: six face down, then a run from the rey to the as. */
function longest(): State {
  const s = deal({ deck: 48, draw: 3 }, 1);
  const run = Array.from({ length: 12 }, (_, i) => (11 - i) * 4 + (i % 2));
  const rest = Array.from({ length: 48 }, (_, i) => i).filter((c) => !run.includes(c));
  const columns = s.columns.map((_, i) =>
    i === 6 ? { cards: [...rest.slice(0, 6), ...run], down: 6 } : { cards: [rest[6 + i]], down: 0 },
  );
  return { ...s, stock: rest.slice(15), waste: rest.slice(12, 15), columns };
}

describe("the layout", () => {
  it.each(ROOMS)("keeps every card on the felt at %i x %i, the longest column too", (w, h) => {
    for (const state of [deal({ deck: 40, draw: 1 }, 1), longest()]) {
      const at = layoutOf(state, { width: w, height: h });
      expect(at.cards.size).toBe(state.options.deck);
      expect(at.felt.width).toBeLessThanOrEqual(w + 0.01);
      for (const c of at.cards.values()) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.x + at.card.width).toBeLessThanOrEqual(at.felt.width + 0.01);
        expect(c.y + at.card.height).toBeLessThanOrEqual(h + 0.01);
      }
      // Two pozo cards never reach the first pila.
      const wasteRight = Math.max(...state.waste.map((c) => at.cards.get(c)!.x), 0);
      if (state.waste.length)
        expect(wasteRight + at.card.width).toBeLessThanOrEqual(at.piles[0].x + 0.01);
    }
  });

  it("lets only face-up cards be taken, and only the last of the pozo", () => {
    const s = longest();
    const at = layoutOf(s, { width: 900, height: 600 });
    expect(s.waste.map((c) => at.cards.get(c)!.source)).toEqual([null, null, { from: "waste" }]);
    expect(s.columns[6].cards.filter((c) => at.cards.get(c)!.source)).toHaveLength(12);
  });

  it("measures how much of a card is over a place", () => {
    const size = { width: 10, height: 20 };
    expect(overlap({ x: 0, y: 0 }, { x: 0, y: 0 }, size)).toBe(1);
    expect(overlap({ x: 5, y: 0 }, { x: 0, y: 10 }, size)).toBe(0.25);
    expect(overlap({ x: 11, y: 0 }, { x: 0, y: 0 }, size)).toBe(0);
  });
});
