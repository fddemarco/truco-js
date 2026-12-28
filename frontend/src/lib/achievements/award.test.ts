import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const shop = vi.hoisted(() => ({ on: true }));
vi.mock("$lib/flags", async (original) => {
  const real = await original<typeof import("$lib/flags")>();
  const flags = new Proxy(real.flags, {
    get: (all, name) => (name === "shop" ? shop.on : Reflect.get(all, name)),
  });
  return { ...real, flags };
});

import { emptyPurse, purse, WELCOME } from "$lib/shop/purse.svelte";
import type { TableView } from "$lib/table/types";
import { saveAssisted } from "$lib/table/storage";
import { ACHIEVEMENTS, awardFor, countOf, prizesOf } from "./award";
import { book, openBook, parseBook, reachedIn, setCounts } from "./book.svelte";
import { levelKey, reached } from "./levels";

/** A one against one partido won by seat 0. */
const over = (id: string, more: object = {}): TableView =>
  ({
    id,
    game: "truco",
    format: "pica_pica",
    target: 30,
    malas_max: 15,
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
};
beforeEach(clear);
afterEach(clear);

describe("counting a finished game", () => {
  it("counts once, and remembers the levels it reached", async () => {
    await awardFor(over("a"), [0], []);
    await awardFor(over("a"), [0], []);
    expect(book.counts["truco.ganador"]).toBe(1);
    expect(reachedIn("a")).toEqual(["truco.ganador.madera", "truco.solista.madera"]);
    await awardFor(over("b"), [0], []);
    expect(book.counts["truco.ganador"]).toBe(2);
    expect(reachedIn("b")).toEqual([]);
  });

  it("counts once even when asked again while it counts", async () => {
    await Promise.all([awardFor(over("a"), [0], []), awardFor(over("a"), [0], [])]);
    expect(book.counts["truco.ganador"]).toBe(1);
  });

  it("leaves out unfinished, ended, watched, shared and assisted games", async () => {
    saveAssisted("helped", "whisper");
    await awardFor(over("playing", { result: null }), [0], []);
    await awardFor(over("ended", { ended: { reason: "forfeit" } }), [0], []);
    await awardFor(over("watched"), [], []);
    await awardFor(over("shared"), [0, 1], []);
    await awardFor(over("helped"), [0], []);
    expect(book.counts).toEqual({});
  });

  it("counts a whole team played by one person", async () => {
    await awardFor(over("team", { format: "parejas" }), [0], [0]);
    expect(book.counts["truco.dupla"]).toBe(1);
  });
});

describe("the fósforos of an achievement", () => {
  const earned = () => purse.fosforos - WELCOME;

  it("come with each level, once, and a win pays nothing by itself", async () => {
    await awardFor(over("a"), [0], []);
    await awardFor(over("a"), [0], []);
    // Ganador and Solista, in wood.
    expect([earned(), prizesOf(reachedIn("a")!)]).toEqual([40, 40]);
    await awardFor(over("b"), [0], []);
    expect(earned()).toBe(40);
  });

  it("don't come again if the counts start over", async () => {
    await awardFor(over("a"), [0], []);
    setCounts({});
    await awardFor(over("b"), [0], []);
    expect(earned()).toBe(40);
  });

  it("wait for the shop where there is none", async () => {
    shop.on = false;
    await awardFor(over("a"), [0], []);
    expect(earned()).toBe(0);
    shop.on = true;
    await awardFor(over("b"), [0], []);
    expect(earned()).toBe(40);
  });

  it("are known for every level", () => {
    for (const [game, { list }] of Object.entries(ACHIEVEMENTS))
      for (const each of list)
        for (const level of each.levels)
          expect(prizesOf([levelKey(game, each, level)]), each.id).toBeGreaterThan(0);
  });
});

it("an achievement of several is as far as the lowest of them", () => {
  const all = ACHIEVEMENTS.truco.list.find((a) => a.id === "todo_terreno")!;
  const counts = Object.fromEntries(all.lowestOf!.map((id) => [`truco.${id}`, 12]));
  expect(reached(all, countOf("truco", all, counts))).toBe(2);
  expect(countOf("truco", all, { ...counts, "truco.dupla": 0 })).toBe(0);
});

describe("a stored book", () => {
  it("keeps what can be read of a broken one", () => {
    const raw = JSON.stringify({
      counts: { "truco.ganador": 3, "truco.dupla": "x", "truco.mudo": -1 },
      met: { "truco.los_conozco_a_todos": ["zorro"], other: [1] },
      games: [["a", []], ["b"], 4],
    });
    expect(parseBook(raw)).toEqual({
      counts: { "truco.ganador": 3 },
      met: { "truco.los_conozco_a_todos": ["zorro"] },
      games: [["a", []]],
    });
  });

  it("starts again from one that isn't ours", () => {
    for (const raw of [null, "{", "3", "null"])
      expect(parseBook(raw)).toEqual({ counts: {}, met: {}, games: [] });
  });

  it("isn't believed once it is edited by hand", () => {
    setCounts({ "truco.ganador": 3 });
    const kept = localStorage.getItem("achievements")!;
    const edited = kept.replace('"truco.ganador":3', '"truco.ganador":249');
    expect(edited).not.toBe(kept);
    for (const developer of [true, false]) {
      expect(openBook(kept, developer).counts).toEqual({ "truco.ganador": 3 });
      expect(openBook(edited, developer).counts).toEqual({});
    }
    const old = '{"counts":{"truco.ganador":3}}';
    expect([openBook(old, true).counts, openBook(old, false).counts]).toEqual([
      { "truco.ganador": 3 },
      {},
    ]);
  });
});
