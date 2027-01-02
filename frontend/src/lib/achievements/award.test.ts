import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const shop = vi.hoisted(() => ({ on: true }));
vi.mock("$lib/flags", async (original) => {
  const real = await original<typeof import("$lib/flags")>();
  const flags = new Proxy(real.flags, {
    get: (all, name) =>
      name === "achievements" ? true : name === "shop" ? shop.on : Reflect.get(all, name),
  });
  return { ...real, flags };
});
vi.mock("./play", () => ({ sync: vi.fn(async () => false) }));

import { emptyPurse, purse, WELCOME } from "$lib/shop/purse.svelte";
import type { TableView } from "$lib/table/types";
import { ACHIEVEMENTS, awardFor, collect, countOf, prizesOf, uncollected } from "./award";
import { book, openBook, parseBook, reachedIn, setCounts } from "./book.svelte";
import { levelKey, reached } from "./levels";
import { sync } from "./play";
import { unlocked } from "./notices.svelte";

/** A one against one match won by seat 0. */
const over = (id: string, more: object = {}): TableView =>
  ({
    id,
    game: "truco",
    format: "pica_pica",
    target: 30,
    lower_half_max: 15,
    score: [30, 20],
    result: { winner: 0 },
    seats: [0, 1].map((seat) => ({ seat, team: seat })),
    player_stats: [],
    ...more,
  }) as unknown as TableView;

const clear = () => {
  localStorage.clear();
  setCounts({});
  emptyPurse();
  shop.on = true;
  unlocked.waiting = [];
};
beforeEach(clear);
afterEach(clear);

describe("counting a finished game", () => {
  it("counts once, and remembers the levels it reached", async () => {
    await awardFor(over("a"), [0], []);
    await awardFor(over("a"), [0], []);
    expect(book.counts["truco.winner"]).toBe(1);
    expect(reachedIn("a")).toEqual(["truco.winner.wood", "truco.soloist.wood"]);
    await awardFor(over("b"), [0], []);
    expect(book.counts["truco.winner"]).toBe(2);
    expect(reachedIn("b")).toEqual([]);
  });

  it("counts once even when asked again while it counts", async () => {
    await Promise.all([awardFor(over("a"), [0], []), awardFor(over("a"), [0], [])]);
    expect(book.counts["truco.winner"]).toBe(1);
  });

  it("leaves out unfinished, ended, watched and shared games", async () => {
    await awardFor(over("playing", { result: null }), [0], []);
    await awardFor(over("ended", { ended: { reason: "forfeit" } }), [0], []);
    await awardFor(over("watched"), [], []);
    await awardFor(over("shared"), [0, 1], []);
    expect(book.counts).toEqual({});
  });

  it("counts a whole team played by one person", async () => {
    await awardFor(over("team", { format: "pairs" }), [0], [0]);
    expect(book.counts["truco.duo"]).toBe(1);
  });
});

describe("saying what was won", () => {
  const said = () => unlocked.waiting.map((u) => `${u.achievement.id}.${u.level.material}`);

  it("comes once, with the game that won it", async () => {
    await awardFor(over("a"), [0], []);
    await vi.waitFor(() => expect(said()).toEqual(["winner.wood", "soloist.wood"]));
    await awardFor(over("a"), [0], []);
    await awardFor(over("b"), [0], []);
    await Promise.resolve();
    expect(unlocked.waiting).toHaveLength(2);
  });

  it("is left to Google Play for whoever is signed in there", async () => {
    vi.mocked(sync).mockResolvedValueOnce(true);
    await awardFor(over("a"), [0], []);
    await Promise.resolve();
    expect(said()).toEqual([]);
  });
});

describe("the matchsticks of an achievement", () => {
  const earned = () => purse.matchsticks - WELCOME;

  const each = (id: string) => ACHIEVEMENTS.truco.list.find((a) => a.id === id)!;

  const due = () => ACHIEVEMENTS.truco.list.filter((a) => uncollected("truco", a).length).length;

  it("wait to be collected, and are paid once", async () => {
    await awardFor(over("a"), [0], []);
    // Winner and Soloist, in wood.
    expect([earned(), due()]).toEqual([0, 2]);
    collect("truco", each("winner"));
    collect("truco", each("winner"));
    expect([earned(), due()]).toEqual([20, 1]);
    expect(uncollected("truco", each("winner"))).toEqual([]);
  });

  it("of several levels come together", () => {
    setCounts({ "truco.winner": each("winner").levels[1].goal });
    collect("truco", each("winner"));
    expect(earned()).toBe(20 + 40);
  });

  it("don't come again if the counts start over", async () => {
    await awardFor(over("a"), [0], []);
    collect("truco", each("winner"));
    setCounts({});
    await awardFor(over("b"), [0], []);
    collect("truco", each("winner"));
    expect(earned()).toBe(20);
  });

  it("wait for the shop where there is none", async () => {
    shop.on = false;
    await awardFor(over("a"), [0], []);
    collect("truco", each("winner"));
    expect([earned(), due()]).toEqual([0, 0]);
    shop.on = true;
    expect(due()).toBe(2);
  });

  it("are known for every level", () => {
    for (const [game, { list }] of Object.entries(ACHIEVEMENTS))
      for (const each of list)
        for (const level of each.levels)
          expect(prizesOf([levelKey(game, each, level)]), each.id).toBeGreaterThan(0);
  });
});

it("an achievement of several is as far as the lowest of them", () => {
  const all = ACHIEVEMENTS.truco.list.find((a) => a.id === "all_rounder")!;
  const counts = Object.fromEntries(all.lowestOf!.map((id) => [`truco.${id}`, 12]));
  expect(reached(all, countOf("truco", all, counts))).toBe(2);
  expect(countOf("truco", all, { ...counts, "truco.duo": 0 })).toBe(0);
});

describe("a stored book", () => {
  it("keeps what can be read of a broken one", () => {
    const raw = JSON.stringify({
      counts: { "truco.winner": 3, "truco.duo": "x", "truco.silent": -1 },
      met: { "truco.know_them_all": ["fox"], other: [1] },
      games: [["a", []], ["b"], 4],
    });
    expect(parseBook(raw)).toEqual({
      counts: { "truco.winner": 3 },
      met: { "truco.know_them_all": ["fox"] },
      games: [["a", []]],
    });
  });

  it("starts again from one that isn't ours", () => {
    for (const raw of [null, "{", "3", "null"])
      expect(parseBook(raw)).toEqual({ counts: {}, met: {}, games: [] });
  });

  it("isn't believed once it is edited by hand", () => {
    setCounts({ "truco.winner": 3 });
    const kept = localStorage.getItem("achievements")!;
    const edited = kept.replace('"truco.winner":3', '"truco.winner":249');
    expect(edited).not.toBe(kept);
    for (const developer of [true, false]) {
      expect(openBook(kept, developer).counts).toEqual({ "truco.winner": 3 });
      expect(openBook(edited, developer).counts).toEqual({});
    }
    const old = '{"counts":{"truco.winner":3}}';
    expect([openBook(old, true).counts, openBook(old, false).counts]).toEqual([
      { "truco.winner": 3 },
      {},
    ]);
  });
});
