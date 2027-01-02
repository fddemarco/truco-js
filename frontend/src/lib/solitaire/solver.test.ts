// @vitest-environment node
import { describe, expect, it } from "vitest";
import { apply, cardOf, deal, isWon, type Options, type State } from "./game";
import { solve } from "./solver";

const WAYS: Options[] = [{ draw: 1 }, { draw: 3 }];

/** Plays a way through by the game's rules. */
const follow = (s: State, moves: Parameters<typeof apply>[1][]) =>
  moves.reduce<State>((at, move) => {
    const next = apply(at, move);
    if (!next) throw new Error("illegal move");
    return next;
  }, s);

describe("the solver", () => {
  it.each(WAYS)("finds a way that the rules allow, in most deals (turning $draw)", (way) => {
    let won = 0;
    for (let seed = 0; seed < 40; seed++) {
      const s = deal(way, seed);
      const found = solve(s, 2000);
      if (found.kind !== "won") continue;
      won++;
      expect(isWon(follow(s, found.moves))).toBe(true);
    }
    expect(won).toBeGreaterThan(28);
  });

  it("goes on from the middle of a game", () => {
    const s = deal(WAYS[1], 3);
    const found = solve(s, 5000);
    if (found.kind !== "won") throw new Error("a deal known to be winnable");
    const half = follow(s, found.moves.slice(0, 20));
    const rest = solve(half, 20000);
    expect(rest.kind).toBe("won");
    if (rest.kind === "won") expect(isWon(follow(half, rest.moves))).toBe(true);
  });

  it("knows when nothing wins", () => {
    // The as of swords is under its own dos, which can only go on a three: they are buried.
    const [as, two, seven] = [cardOf(0, 0), cardOf(1, 0), cardOf(6, 1)];
    const empty = { cards: [], down: 0 };
    const s: State = {
      options: WAYS[0],
      stock: [],
      waste: [],
      piles: [0, 0, 12, 12],
      columns: [
        { cards: [as, two], down: 1 },
        { cards: [seven], down: 0 },
        ...Array(5).fill(empty),
      ],
    };
    expect(solve(s)).toEqual({ kind: "lost" });
  });

  it("gives up at its limit", () => {
    expect(solve(deal(WAYS[0], 1), 0)).toEqual({ kind: "unknown" });
  });
});
