import { describe, expect, it } from "vitest";
import { freeze, saved, thaw } from "./saved";

class Hand {
  cards = new Map([[1, ["7e"]]]);
  active = new Set([0, 1]);
  get size() {
    return this.cards.size;
  }
}
saved("test.hand", Hand);

describe("a saved game", () => {
  it("comes back with its classes, maps and sets, and what was one object still is", () => {
    const hand = new Hand();
    const back = thaw(freeze({ now: hand, last: hand, none: null, points: [1, null] })) as {
      now: Hand;
      last: Hand;
    };
    expect(back).toEqual({ now: hand, last: hand, none: null, points: [1, null] });
    expect(back.now).toBe(back.last);
    expect(back.now.size).toBe(1);
  });

  it("may point to itself", () => {
    const table: { self?: object } = {};
    table.self = table;
    const back = thaw(freeze(table)) as typeof table;
    expect(back.self).toBe(back);
  });

  it("refuses what it couldn't bring back", () => {
    expect(() => freeze({ at: new Date() })).toThrow("Date");
    expect(() => freeze({ deal: () => 1 })).toThrow("function");
    expect(() => thaw('[["test.gone"]]')).toThrow("test.gone");
  });
});
