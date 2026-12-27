import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView } from "$lib/api/client";
import { api } from "$lib/api/client";
import { profile } from "$lib/profile.svelte";
import { DEFAULT_SCORING } from "$lib/scoring";
import { createTable } from "$lib/table/create";
import { deal, leagueOf, lookBack, scoringFor, tell } from "./partido";
import {
  chooseHero,
  currentTier,
  finish,
  isOpen,
  nextIn,
  parseStory,
  seriesState,
  setStory,
  sit,
  startLeague,
  startSeries,
  story,
} from "./story.svelte";
import { TIERS, type TierId } from "./tiers";

vi.mock("$lib/table/create", () => ({ createTable: vi.fn() }));

let games = 0;
/** Deals the player's next partido of a league and ends it. */
async function play(tier: TierId, won: boolean) {
  const next = nextIn(tier);
  if (next?.kind !== "match" && next?.kind !== "playoff") throw new Error("nothing to play");
  const id = `local.${++games}`;
  sit({ id, tier, kind: next.kind, rival: next.rival });
  await finish(id, won ? [15, 5] : [5, 15]);
}
async function series(tier: TierId, won: boolean) {
  const id = `local.${++games}`;
  sit({ id, tier, kind: "series", rival: TIERS[tier].rivals.length });
  await finish(id, won ? [15, 5] : [5, 15]);
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  setStory({});
});

describe("the story", () => {
  it("opens a league when the one before is won, and goes on in it", async () => {
    chooseHero("novato");
    expect(currentTier()).toBe("barrial");
    expect(isOpen("provincial")).toBe(false);
    startLeague("provincial");
    expect(story().leagues.provincial).toBeUndefined();

    startLeague("barrial", 5);
    for (let i = 0; i < 3; i++) await play("barrial", true);
    expect(story().won).toEqual(["barrial"]);
    expect(isOpen("provincial")).toBe(true);
    expect(currentTier()).toBe("provincial");
  });

  it("doesn't let a lost partido be played again, but a league can start over", async () => {
    startLeague("barrial", 5);
    await play("barrial", false);
    expect(nextIn("barrial")).toMatchObject({ rival: 2 });
    startLeague("barrial", 6);
    expect(nextIn("barrial")).toMatchObject({ rival: 1 });
    expect(story().leagues.barrial?.matches).toEqual([]);
  });

  it("keeps what was won when its league is played again", async () => {
    setStory({ won: ["barrial"] });
    startLeague("barrial", 5);
    for (let i = 0; i < 3; i++) await play("barrial", false);
    expect(nextIn("barrial")?.kind).toBe("lost");
    expect(story().won).toEqual(["barrial"]);
  });

  it("can't drop a league with its partido on the table", () => {
    startLeague("barrial", 5);
    sit({ id: "local.x", tier: "barrial", kind: "match", rival: 1 });
    startLeague("barrial", 6);
    expect(story().leagues.barrial?.seed).toBe(5);
  });

  it("counts a partido once, and no other game", async () => {
    startLeague("barrial", 5);
    sit({ id: "local.mine", tier: "barrial", kind: "match", rival: 1 });
    await finish("local.other", [15, 5]);
    expect(story().table?.id).toBe("local.mine");
    await finish("local.mine", [15, 5]);
    const { leagues } = story();
    await finish("local.mine", [15, 5]);
    expect(story().leagues).toBe(leagues);
  });

  it("has a series against a champion whose league was won", async () => {
    startSeries("barrial");
    expect(seriesState("barrial")).toBe("locked");
    setStory({ won: ["barrial"] });
    expect(seriesState("barrial")).toBe("playing");
    await series("barrial", true);
    await series("barrial", false);
    await series("barrial", false);
    expect(seriesState("barrial")).toBe("lost");
    expect(story().beaten).toEqual([]);
    startSeries("barrial");
    await series("barrial", true);
    await series("barrial", true);
    expect(seriesState("barrial")).toBe("won");
    expect(story().beaten).toEqual(["barrial"]);
    startSeries("barrial");
    expect(story().beaten).toEqual(["barrial"]);
  });

  it("is read back as it was kept", async () => {
    chooseHero("novato");
    startLeague("barrial", 5);
    await play("barrial", true);
    sit({ id: "local.x", tier: "barrial", kind: "match", rival: 2 });
    expect(parseStory(localStorage.getItem("story"))).toEqual(story());
  });

  it("leaves out what it can't read, and keeps the rest", () => {
    const raw = {
      hero: "roca",
      won: ["barrial", "galaxia"],
      beaten: 3,
      leagues: { barrial: { seed: 1, matches: "x" }, provincial: null },
      series: { barrial: [1, 9], provincial: [1, 1], mundial: [6, 6] },
      table: { id: "local.x", tier: "barrial", kind: "match", rival: 0 },
    };
    expect(parseStory(JSON.stringify(raw))).toEqual({
      hero: null,
      won: ["barrial"],
      beaten: [],
      leagues: {},
      series: { provincial: [1, 1] },
      table: null,
    });
    for (const bad of [null, "", "{", "3", "[]"]) expect(parseStory(bad).won).toEqual([]);
  });
});

describe("a partido of the story", () => {
  const view = (id: string, more: object) =>
    ({
      id,
      seats: [{ team: 0 }, { team: 1 }],
      score: [0, 0],
      target: 15,
      result: null,
      ended: null,
      ...more,
    }) as GameView;

  it("is dealt with the rival's bot, name and version", async () => {
    vi.mocked(createTable).mockResolvedValue({ id: "local.n" });
    profile.name = "Ana";
    setStory({ won: ["barrial", "provincial"] });
    startLeague("nacional", 5);
    expect(await deal("nacional", "match", 4)).toEqual({ path: "/play/local.n" });
    const { body, bots } = vi.mocked(createTable).mock.calls[0][0];
    expect(bots).toEqual({ 1: "codicioso~10" });
    expect(body).toMatchObject({
      mode: "strict",
      format: "pica_pica",
      team_names: ["Ana", "Cometa"],
      seats: [{ kind: "human" }, { name: "Cometa", client_bot: "codicioso~10" }],
      scoring: { target: 40, flor: true, early_mazo: 2 },
    });
    expect(leagueOf("local.n")).toBe("/truco/story/nacional");
    // While it isn't over, there is no other.
    expect(await deal("nacional", "series", 5)).toEqual({ path: "/play/local.n" });
    expect(createTable).toHaveBeenCalledTimes(1);
  });

  it("isn't on the table when it couldn't be dealt", async () => {
    vi.mocked(createTable).mockResolvedValue({ error: "no" });
    expect(await deal("barrial", "match", 1)).toEqual({ error: "no" });
    expect(story().table).toBeNull();
  });

  it("goes by the reglamento in a tie-break and against the champions", () => {
    const [chispa] = TIERS.nacional.rivals;
    expect(scoringFor("nacional", "match", chispa)).toMatchObject({ falta: "partido", target: 30 });
    expect(scoringFor("nacional", "playoff", chispa)).toEqual(DEFAULT_SCORING);
    expect(scoringFor("barrial", "series", TIERS.barrial.rivals[2]).target).toBe(15);
  });

  it("tells the story when it is over, won, lost or given up", async () => {
    startLeague("barrial", 5);
    sit({ id: "a", tier: "barrial", kind: "match", rival: 1 });
    await tell(view("a", {}));
    expect(story().table).not.toBeNull();
    await tell(view("a", { score: [15, 9], result: { winner: 0 } }));
    sit({ id: "b", tier: "barrial", kind: "match", rival: 2 });
    await tell(view("b", { score: [7, 3], ended: { reason: "forfeit", seat: 0, winners: [1] } }));
    const mine = story().leagues.barrial!.matches.filter((m) => m.a === 0);
    // Given up at 7 to 3, the rival gets all of theirs.
    expect(mine).toEqual([
      { a: 0, b: 1, won: [1, 0], points: [15, 9] },
      { a: 0, b: 2, won: [0, 1], points: [7, 15] },
    ]);
  });

  it("is looked for when the player comes back without it", async () => {
    const answer = (res: object) => vi.spyOn(api, "GET").mockResolvedValue(res as never);
    expect(await lookBack()).toBeNull();
    startLeague("barrial", 5);
    sit({ id: "a", tier: "barrial", kind: "match", rival: 1 });
    vi.spyOn(api, "GET").mockRejectedValue(new Error("offline"));
    expect(await lookBack()).toBe("open");
    answer({ data: view("a", {}), response: { status: 200 } });
    expect(await lookBack()).toBe("open");
    answer({
      data: view("a", { score: [15, 9], result: { winner: 0 } }),
      response: { status: 200 },
    });
    expect(await lookBack()).toBe("ended");
    sit({ id: "b", tier: "barrial", kind: "match", rival: 2 });
    answer({ error: {}, response: { status: 404 } });
    expect(await lookBack()).toBe("gone");
    expect(nextIn("barrial")).toMatchObject({ rival: 3 });
    expect(story().leagues.barrial!.matches).toContainEqual({
      a: 0,
      b: 2,
      won: [0, 1],
      points: [0, 15],
    });
  });
});
