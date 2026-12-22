import { mix, Rng } from "@juegos/lab/rng";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { blockedBy, freePairs, freeTiles, isFree, shapeOf } from "./board";
import { dealPairs, newDeal, pairUp } from "./deal";
import {
  boardOf,
  canUndo,
  clock,
  countWin,
  hintFor,
  isStuck,
  isWon,
  newGame,
  parseGame,
  parseRecords,
  recordOf,
  restart,
  shapeFor,
  shuffle,
  take,
  unaided,
  undo,
  type Game,
} from "./game";
import { bestPair, playout } from "./hint";
import { LAYOUTS, type LayoutId, type Place } from "./layouts";
import { defaultLayout, loadOptions, optionsSave } from "./store";
import { FACES, faceName, faceSrc, fullSet, groupOf, matches } from "./tiles";

const at = (...list: [number, number, number][]): Place[] => list.map(([x, y, z]) => ({ x, y, z }));
const full = (n: number) => new Uint8Array(n).fill(1);

/** The game after taking `n` pairs the hint suggests. */
function play(game: Game, n: number): Game {
  for (let i = 0; i < n; i++) {
    const board = boardOf(game)!;
    const [a, b] = hintFor(game, board)!.pair;
    game = take(game, board, a, b)!;
  }
  return game;
}

/** Takes the first free pair again and again until none is left. */
function untilStuck(layout: LayoutId, seed: number): Game {
  let game = newGame(layout, seed);
  for (;;) {
    const board = boardOf(game)!;
    const pair = freePairs(board.shape, board.present, board.faces)[0];
    if (!pair) return game;
    game = take(game, board, pair[0], pair[1])!;
  }
}

describe("the tiles (M1)", () => {
  it("are 144, with 42 faces, each with its image and its name", () => {
    expect(fullSet()).toHaveLength(144);
    expect(new Set(FACES).size).toBe(42);
    for (const face of FACES)
      for (const locale of ["es", "en"] as const) {
        expect(existsSync(`static${faceSrc(face, locale)}`), face).toBe(true);
        expect(faceName(face, locale)).toBeTruthy();
      }
    expect(faceName("d5", "es")).toBe("5 de círculos");
    expect(faceName("b1", "en")).toBe("1 of bamboos");
    expect(faceSrc("ww", "en")).not.toBe(faceSrc("ww", "es"));
  });

  it("match their own face, any flower a flower, any season a season (M2.2)", () => {
    expect(matches("d5", "d5")).toBe(true);
    expect(matches("d5", "b5")).toBe(false);
    expect(matches("dr", "dg")).toBe(false);
    expect(matches("f1", "f4")).toBe(true);
    expect(matches("s1", "s3")).toBe(true);
    expect(matches("f1", "s1")).toBe(false);
  });
});

describe("free tiles (M2.1)", () => {
  it("need one open side", () => {
    const shape = shapeOf(at([0, 0, 0], [2, 0, 0], [4, 0, 0]));
    expect(freeTiles(shape, full(3))).toEqual([0, 2]);
    expect(blockedBy(shape, full(3), 1)).toBe("sides");
    expect(isFree(shape, Uint8Array.of(0, 1, 1), 1)).toBe(true);
    expect(isFree(shape, Uint8Array.of(0, 1, 1), 0)).toBe(false); // already taken
  });

  it("are closed in by neighbours half a row off, and not by the ones above and below", () => {
    const halves = shapeOf(at([2, 1, 0], [0, 0, 0], [4, 2, 0]));
    expect(isFree(halves, full(3), 0)).toBe(false);
    const column = shapeOf(at([0, 2, 0], [0, 0, 0], [0, 4, 0]));
    expect(freeTiles(column, full(3))).toEqual([0, 1, 2]);
  });

  it("have nothing on top, not even partly", () => {
    const shape = shapeOf(at([0, 0, 0], [2, 0, 0], [1, 1, 1]));
    expect(freeTiles(shape, full(3))).toEqual([2]);
    expect(blockedBy(shape, full(3), 0)).toBe("above");
    expect(freeTiles(shape, Uint8Array.of(1, 1, 0))).toEqual([0, 1]);
  });
});

describe.each(LAYOUTS.map((l) => [l.id, l] as const))("the layout %s (M3)", (id, layout) => {
  const shape = shapeFor(id);

  it("holds up: no two tiles in one place, and each on top of another", () => {
    const over = (p: Place, q: Place) => Math.abs(p.x - q.x) < 2 && Math.abs(p.y - q.y) < 2;
    layout.places.forEach((p, i) => {
      expect(layout.places.some((q, j) => j > i && q.z === p.z && over(p, q))).toBe(false);
      if (p.z > 0) expect(layout.places.some((q) => q.z === p.z - 1 && over(p, q))).toBe(true);
    });
  });

  it("deals pairs of the set, in an order that clears the table (M4.1)", () => {
    for (let seed = 0; seed < 10; seed++) {
      const { faces, solution } = newDeal(shape, new Rng(seed));
      const spare = fullSet();
      for (const f of faces) {
        expect(spare).toContain(f);
        spare.splice(spare.indexOf(f), 1);
      }
      const present = full(shape.size);
      for (const [a, b] of solution) {
        expect(isFree(shape, present, a) && isFree(shape, present, b)).toBe(true);
        expect(matches(faces[a], faces[b])).toBe(true);
        present[a] = present[b] = 0;
      }
      expect(present.every((p) => p === 0)).toBe(true);
    }
  });

  it("is as hard as it says, played at random (M3.3)", () => {
    let wins = 0;
    const [deals, games] = [400, 12];
    for (let seed = 0; seed < deals; seed++) {
      const groups = newDeal(shape, new Rng(seed)).faces.map(groupOf);
      const ids = [...new Set(groups)];
      const group = Int16Array.from(groups, (g) => ids.indexOf(g));
      const count = Uint8Array.from(ids, (id) => groups.filter((g) => g === id).length);
      for (let i = 0; i < games; i++)
        if (playout(shape, full(shape.size), group, count, new Rng(mix(seed, i))) === 0) wins++;
    }
    const share = wins / (deals * games);
    const level = share > 0.5 ? "easy" : share > 0.25 ? "medium" : "hard";
    expect(`mahjong.${level}`, `${share}`).toBe(layout.level);
  });

  it("can be won following the hints (M5.1)", () => {
    const game = play(newGame(id, 7), layout.places.length / 2);
    expect(isWon(boardOf(game)!)).toBe(true);
  });
});

it("has the layouts' tiles the rules say (M3.1)", () => {
  expect(LAYOUTS.map((l) => [l.id, l.places.length])).toEqual([
    ["tortuga", 144],
    ["cancha", 144],
    ["mate", 144],
    ["sol", 100],
    ["obelisco", 72],
  ]);
});

describe("a deal", () => {
  it("is the same for the same seed: change DEAL_VERSION when this changes", () => {
    const code = (id: LayoutId) =>
      mix(...newDeal(shapeFor(id), new Rng(2026)).faces.map((f) => FACES.indexOf(f)));
    expect(Object.fromEntries(LAYOUTS.map((l) => [l.id, code(l.id)]))).toMatchInlineSnapshot(`
      {
        "cancha": 575389255,
        "mate": 3733291223,
        "obelisco": 928278417,
        "sol": 1311008952,
        "tortuga": 1736093970,
      }
    `);
  });

  it("can't be made over two tiles in one stack", () => {
    const shape = shapeOf(at([0, 0, 0], [0, 0, 1]));
    expect(dealPairs(shape, full(2), [["dr", "dr"]], new Rng(1))).toBeNull();
  });

  it("pairs up whatever is left, flowers with flowers", () => {
    const pairs = pairUp(["f1", "dr", "f3", "dr", "s1", "s2"], new Rng(3));
    expect(pairs).toHaveLength(3);
    for (const [a, b] of pairs) expect(groupOf(a)).toBe(groupOf(b));
  });
});

describe("the hint (M5.1)", () => {
  // The three dragons are free; only taking the one on top leaves another pair.
  const shape = shapeOf(
    at([0, 0, 0], [4, 0, 0], [4, 0, 1], [9, 0, 0], [13, 0, 0], [16, 0, 0], [16, 0, 1]),
  );
  const faces = ["dr", "d4", "dr", "dr", "d4", "dr", "b2"];

  it("keeps clear of a pair that gets the game stuck", () => {
    const hint = bestPair(shape, full(7), faces, new Rng(1))!;
    expect(hint.pair).toContain(2);
  });

  it("is a safe pair when all of a face are free, and nothing when there is no pair", () => {
    const flat = shapeOf(at([0, 0, 0], [4, 0, 0], [8, 0, 0]));
    expect(bestPair(flat, full(3), ["b1", "d2", "b1"], new Rng(1))).toEqual({
      pair: [0, 2],
      wins: 1,
    });
    expect(bestPair(flat, full(3), ["b1", "d2", "b3"], new Rng(1))).toBeNull();
  });
});

describe("a game", () => {
  it("takes only two free tiles that match (M2)", () => {
    const game = newGame("obelisco", 5);
    const board = boardOf(game)!;
    const [a, b] = freePairs(board.shape, board.present, board.faces)[0];
    const blocked = board.faces.findIndex((_, t) => !isFree(board.shape, board.present, t));
    const other = freeTiles(board.shape, board.present).find(
      (t) => !matches(board.faces[t], board.faces[a]),
    )!;
    expect(take(game, board, a, a)).toBeNull();
    expect(take(game, board, a, blocked)).toBeNull();
    expect(take(game, board, a, other)).toBeNull();
    const next = take(game, board, a, b)!;
    expect(boardOf(next)!.left).toBe(70);
    expect(game.moves).toHaveLength(0);
  });

  it("goes back a pair at a time, but not past a shuffle (M5.3)", () => {
    let game = play(newGame("obelisco", 5), 3);
    expect(undo(game).moves).toEqual(game.moves.slice(0, 2));
    game = shuffle(game, boardOf(game)!)!;
    expect(canUndo(game)).toBe(false);
    expect(undo(game)).toBe(game);
    const more = play(game, 1);
    expect(undo(more)).toEqual(game);
  });

  it("gets stuck, and a shuffle makes it winnable again (M2.4, M5.2)", () => {
    const stuck = Array.from({ length: 40 }, (_, seed) => untilStuck("mate", seed)).find(
      (g) => boardOf(g)!.left > 20,
    )!;
    const before = boardOf(stuck)!;
    expect(isStuck(before)).toBe(true);
    const game = shuffle(stuck, before)!;
    const after = boardOf(game)!;
    const tiles = (b: typeof after) => b.faces.filter((_, t) => b.present[t]).sort();
    expect(tiles(after)).toEqual(tiles(before));
    expect(isWon(boardOf(play(game, after.left / 2))!)).toBe(true);
  });

  it("starts the same deal again (M5.4), which is no record", () => {
    const game = play(newGame("sol", 9), 4);
    const again = restart(game);
    expect(boardOf(again)!.faces).toEqual(boardOf(newGame("sol", 9))!.faces);
    expect(again.moves).toEqual([]);
    expect(unaided(again)).toBe(false);
  });

  it("counts wins, and the best time of the unaided ones (M6.2)", () => {
    const won = (more: Partial<Game>) => ({ ...newGame("sol", 1), ms: 60_000, ...more });
    let { records, isBest } = countWin({}, won({ hints: 1 }));
    expect([isBest, recordOf(records, "sol")]).toEqual([false, { won: 1, best: null }]);
    ({ records, isBest } = countWin(records, won({})));
    expect([isBest, recordOf(records, "sol")]).toEqual([true, { won: 2, best: 60_000 }]);
    ({ records, isBest } = countWin(records, won({ ms: 90_000 })));
    expect([isBest, recordOf(records, "sol")]).toEqual([false, { won: 3, best: 60_000 }]);
    expect(recordOf(records, "mate")).toEqual({ won: 0, best: null });
  });

  it("says the time like a clock", () => {
    expect(clock(0)).toBe("0:00");
    expect(clock(754_900)).toBe("12:34");
    expect(clock(3_723_000)).toBe("1:02:03");
  });
});

describe("what is kept", () => {
  const roundTrip = (value: unknown) => JSON.parse(JSON.stringify(value));

  it("reads a game back, shuffles included", () => {
    let game = play(newGame("obelisco", 11), 2);
    game = play(shuffle(game, boardOf(game)!)!, 2);
    expect(parseGame(roundTrip(game))).toEqual(game);
  });

  it("drops a game it can't go on with", () => {
    const game = play(newGame("obelisco", 11), 2);
    const [a, b] = game.moves[0];
    const bad: unknown[] = [
      null,
      "x",
      { ...game, v: 0 },
      { ...game, layout: "nada" },
      { ...game, seed: -1 },
      { ...game, ms: "1" },
      { ...game, again: undefined },
      { ...game, moves: [[a, 999]] },
      { ...game, moves: [[a, b, 1]] },
      { ...game, moves: [...game.moves, [a, b]] }, // taken twice
      { ...game, shuffles: [5] }, // after moves that weren't made
      { ...game, shuffles: "no" },
    ];
    for (const raw of bad) expect(parseGame(raw)).toBeNull();
  });

  it("reads the records of the layouts there are", () => {
    expect(
      parseRecords({ sol: { won: 2, best: 5 }, nada: { won: 1, best: 1 }, mate: null }),
    ).toEqual({ sol: { won: 2, best: 5 } });
    expect(parseRecords(null)).toBeNull();
  });

  describe("the options", () => {
    beforeEach(() => localStorage.clear());
    afterEach(() => vi.unstubAllGlobals());

    it("start with the layout that fits the screen, and hold the player's own", () => {
      vi.stubGlobal("matchMedia", (q: string) => ({ matches: q.includes("portrait") }));
      expect(defaultLayout()).toBe("sol");
      vi.stubGlobal("matchMedia", () => ({ matches: false }));
      expect(loadOptions()).toEqual({ layout: "tortuga", assisted: true });
      optionsSave.save({ layout: "sol", assisted: false });
      expect(loadOptions()).toEqual({ layout: "sol", assisted: false });
    });
  });
});
