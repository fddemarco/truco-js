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

/** The longest column there can be: six face down, then a run from the king to the as. */
function longest(): State {
  const s = deal({ draw: 3 }, 1);
  const run = Array.from({ length: 12 }, (_, i) => (11 - i) * 4 + (i % 2));
  const rest = Array.from({ length: 48 }, (_, i) => i).filter((c) => !run.includes(c));
  const columns = s.columns.map((_, i) =>
    i === 6 ? { cards: [...rest.slice(0, 6), ...run], down: 6 } : { cards: [rest[6 + i]], down: 0 },
  );
  return { ...s, stock: rest.slice(15), waste: rest.slice(12, 15), columns };
}

describe("the layout", () => {
  it.each(ROOMS)("keeps every card on the felt at %i x %i, the longest column too", (w, h) => {
    for (const state of [deal({ draw: 1 }, 1), longest()]) {
      const at = layoutOf(state, { width: w, height: h });
      expect(at.cards.size).toBe(48);
      expect(at.felt.width).toBeLessThanOrEqual(w + 0.01);
      for (const c of at.cards.values()) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.x + at.card.width).toBeLessThanOrEqual(at.felt.width + 0.01);
        expect(c.y + at.card.height).toBeLessThanOrEqual(h + 0.01);
      }
      // Nothing of one place is over another: the piles, the stock, the waste and each column.
      const places = [
        ...at.piles.map((box) => [box]),
        [at.stock],
        [at.waste, ...state.waste.map((c) => at.cards.get(c)!)],
        ...state.columns.map((c, i) => [at.columns[i], ...c.cards.map((x) => at.cards.get(x)!)]),
      ];
      places.forEach((a, i) =>
        places.slice(i + 1).forEach((b) => {
          for (const p of a) for (const q of b) expect(overlap(p, q, at.card)).toBeLessThan(0.001);
        }),
      );
    }
  });

  it("lays the columns on their side on a phone held upright, and leaves each number in sight", () => {
    const s = longest();
    const at = layoutOf(s, { width: 390, height: 660 });
    expect(at.sideways).toBe(true);
    expect(new Set(at.columns.map((c) => c.y)).size).toBe(7);
    const xs = s.columns[6].cards.slice(6).map((c) => at.cards.get(c)!.x);
    // The number printed on a card ends at a quarter of its width.
    xs.slice(1).forEach((x, i) => expect(x - xs[i]).toBeGreaterThan(at.card.width * 0.3));
    // Even the longest row leaves room before the piles.
    const end = xs[xs.length - 1] + at.card.width;
    expect(at.piles[0].x - end).toBeGreaterThanOrEqual(13.9);
    for (const [width, height] of [
      [844, 260],
      [1366, 640],
    ])
      expect(layoutOf(s, { width, height }).sideways).toBe(false);
  });

  it("lets only face-up cards be taken, and only the last of the waste", () => {
    const s = longest();
    const at = layoutOf(s, { width: 900, height: 600 });
    expect(s.waste.map((c) => at.cards.get(c)!.source)).toEqual([null, null, { from: "waste" }]);
    for (const c of s.waste) expect(at.cards.get(c)).toMatchObject(at.waste);
    expect(s.columns[6].cards.filter((c) => at.cards.get(c)!.source)).toHaveLength(12);
  });

  it("measures how much of a card is over a place", () => {
    const size = { width: 10, height: 20 };
    expect(overlap({ x: 0, y: 0 }, { x: 0, y: 0 }, size)).toBe(1);
    expect(overlap({ x: 5, y: 0 }, { x: 0, y: 10 }, size)).toBe(0.25);
    expect(overlap({ x: 11, y: 0 }, { x: 0, y: 0 }, size)).toBe(0);
  });
});
