import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView } from "$lib/api/client";
import { api } from "$lib/api/client";
import { flags, type Flags } from "$lib/flags";
import { profile } from "$lib/profile.svelte";
import { DEFAULT_SCORING } from "$lib/scoring";
import { FULL } from "$lib/shop/products";
import { addMatchsticks, emptyPurse, purse, setPaid } from "$lib/shop/purse.svelte";
import { createTable } from "$lib/table/create";
import { deal, leagueOf, lookBack, scoringFor, tell } from "./match";
import {
  chooseHero,
  currentTier,
  finish,
  isOpen,
  isTravelling,
  look,
  nextIn,
  parseStory,
  seriesState,
  setStory,
  sit,
  skipPrice,
  skipWait,
  startLeague,
  startSeries,
  story,
  tierOf,
  versionIn,
  waitLeft,
} from "./story.svelte";
import { versionFor } from "./league";
import { TIER_IDS, TIERS, type TierId } from "./tiers";

vi.mock("$lib/table/create", () => ({ createTable: vi.fn() }));

let games = 0;
/** Deals the player's next match of a league and ends it. */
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
    chooseHero("rookie");
    expect(currentTier()).toBe("neighborhood");
    expect(isOpen("provincial")).toBe(false);
    startLeague("provincial");
    expect(story().leagues.provincial).toBeUndefined();

    startLeague("neighborhood", 5);
    for (let i = 0; i < 6; i++) await play("neighborhood", true);
    expect(story().won).toEqual(["neighborhood"]);
    expect(isOpen("provincial")).toBe(true);
    expect(currentTier()).toBe("provincial");
  });

  it("doesn't let a lost match be played again, but a league can start over", async () => {
    startLeague("neighborhood", 5);
    await play("neighborhood", false);
    expect(nextIn("neighborhood")).toMatchObject({ rival: 2 });
    startLeague("neighborhood", 6);
    expect(nextIn("neighborhood")).toMatchObject({ rival: 1 });
    expect(story().leagues.neighborhood?.matches).toEqual([]);
  });

  it("keeps what was won when its league is played again", async () => {
    setStory({ won: ["neighborhood"] });
    startLeague("neighborhood", 5);
    for (let i = 0; i < 6; i++) await play("neighborhood", false);
    expect(nextIn("neighborhood")?.kind).toBe("lost");
    expect(story().won).toEqual(["neighborhood"]);
  });

  it("can't drop a league with its match on the table", () => {
    startLeague("neighborhood", 5);
    sit({ id: "local.x", tier: "neighborhood", kind: "match", rival: 1 });
    startLeague("neighborhood", 6);
    expect(story().leagues.neighborhood?.seed).toBe(5);
  });

  it("counts a match once, and no other game", async () => {
    startLeague("neighborhood", 5);
    sit({ id: "local.mine", tier: "neighborhood", kind: "match", rival: 1 });
    await finish("local.other", [15, 5]);
    expect(story().table?.id).toBe("local.mine");
    await finish("local.mine", [15, 5]);
    const { leagues } = story();
    await finish("local.mine", [15, 5]);
    expect(story().leagues).toBe(leagues);
  });

  it("has a series against the world champion once the World is won", async () => {
    startSeries("world");
    expect(seriesState("world")).toBe("locked");
    setStory({ won: [...TIER_IDS] });
    expect(seriesState("world")).toBe("playing");
    for (let i = 0; i < 5; i++) await series("world", true);
    for (let i = 0; i < 6; i++) await series("world", false);
    expect(seriesState("world")).toBe("lost");
    expect(story().beaten).toEqual([]);
    startSeries("world");
    for (let i = 0; i < 6; i++) await series("world", true);
    expect(seriesState("world")).toBe("won");
    expect(story().beaten).toEqual(["world"]);
    startSeries("world");
    expect(story().beaten).toEqual(["world"]);
  });

  it("has no series after the other leagues, even one that was halfway", () => {
    setStory({ won: ["neighborhood"] });
    startSeries("neighborhood");
    expect([seriesState("neighborhood"), story().series]).toEqual(["locked", {}]);
    const table = { id: "local.x", tier: "neighborhood", kind: "series", rival: 3 };
    const old = { won: ["neighborhood"], series: { neighborhood: [1, 0] }, table };
    expect(parseStory(JSON.stringify(old))).toMatchObject({ series: {}, table: null });
  });

  it("is read back as it was kept", async () => {
    chooseHero("rookie");
    startLeague("neighborhood", 5);
    await play("neighborhood", true);
    sit({ id: "local.x", tier: "neighborhood", kind: "match", rival: 2 });
    expect(parseStory(localStorage.getItem("story"))).toEqual(story());
  });

  it("goes on as Rookie for whoever began as Novice, with all they won", () => {
    const switches = flags as Flags;
    const raw = JSON.stringify({
      ...story(),
      hero: "novice",
      won: ["neighborhood"],
      bested: ["pupil"],
    });
    expect(parseStory(raw)).toMatchObject({
      hero: "rookie",
      won: ["neighborhood"],
      bested: ["pupil"],
    });
    switches.noviceStory = true;
    expect(parseStory(raw).hero).toBe("novice");
    switches.noviceStory = false;
  });

  it("leaves out what it can't read, and keeps the rest", () => {
    const raw = {
      hero: "rock",
      won: ["neighborhood", "galaxy"],
      beaten: 3,
      bested: ["sparkle", "nobody"],
      leagues: { neighborhood: { seed: 1, matches: "x" }, provincial: null },
      series: { neighborhood: [1, 1], world: [6, 6] },
      table: { id: "local.x", tier: "neighborhood", kind: "match", rival: 0 },
      waits: {
        neighborhood: { from: "x", minutes: 1 },
        national: null,
        world: { from: 5, minutes: 20 },
      },
    };
    expect(parseStory(JSON.stringify(raw))).toEqual({
      hero: null,
      won: ["neighborhood"],
      beaten: [],
      leagues: {},
      series: {},
      table: null,
      waits: { world: { from: 5, minutes: 20 } },
      bested: ["sparkle"],
      final: false,
      lesson: null,
      classes: [],
      declined: false,
      taught: false,
      read: [],
    });
    for (const bad of [null, "", "{", "3", "[]"]) expect(parseStory(bad).won).toEqual([]);
  });
});

describe("a match of the story", () => {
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
    setStory({ won: ["neighborhood", "provincial"] });
    startLeague("national", 5);
    expect(await deal("national", "match", 4)).toEqual({ path: "/play/local.n" });
    const { body, bots } = vi.mocked(createTable).mock.calls[0][0];
    expect(bots).toEqual({ 1: "greedy~50" });
    expect(body).toMatchObject({
      mode: "strict",
      format: "pica_pica",
      team_names: ["Ana", "Cometa"],
      seats: [{ kind: "human" }, { name: "Cometa", client_bot: "greedy~50" }],
      scoring: { target: 40, flor: true, early_fold: 2 },
    });
    expect(leagueOf("local.n")).toBe("/truco/story/national");
    // While it isn't over, there is no other.
    expect(await deal("world", "series", 8)).toEqual({ path: "/play/local.n" });
    expect(createTable).toHaveBeenCalledTimes(1);
  });

  it("isn't on the table when it couldn't be dealt", async () => {
    vi.mocked(createTable).mockResolvedValue({ error: "no" });
    expect(await deal("neighborhood", "match", 1)).toEqual({ error: "no" });
    expect(story().table).toBeNull();
  });

  it("goes by the rulebook in a tie-break and against the champion", () => {
    const [spark] = TIERS.national.rivals;
    expect(scoringFor("national", "match", spark)).toMatchObject({ falta: "match", target: 30 });
    expect(scoringFor("national", "playoff", spark)).toEqual(DEFAULT_SCORING);
    const shark = TIERS.world.rivals[7];
    expect(scoringFor("world", "series", shark, "bonaerense")).toEqual(DEFAULT_SCORING);
  });

  it("goes by a version drawn for it in the World, and another in the second leg", async () => {
    setStory({ won: ["neighborhood", "provincial", "national"] });
    const drawn = (seed: number, leg: number) => versionFor(TIERS.world, 1, leg, seed);
    let seed = 0;
    while (drawn(seed, 0) !== "bonaerense" || drawn(seed, 1) !== "mendocino") seed++;
    startLeague("world", seed);
    vi.mocked(createTable).mockClear().mockResolvedValue({ id: "local.m" });
    await deal("world", "match", 1);
    expect(vi.mocked(createTable).mock.calls[0][0].body).toMatchObject({
      scoring: { target: 40, flor: true },
    });
    await finish("local.m", [40, 3]);
    expect(versionIn("world", 1)).toBe("mendocino");
    for (let i = 1; i < 8; i++) await play("world", true);
    expect(nextIn("world")).toMatchObject({ rival: 1, leg: 1 });
  });

  it("tells the story when it is over, won, lost or given up", async () => {
    startLeague("neighborhood", 5);
    sit({ id: "a", tier: "neighborhood", kind: "match", rival: 1 });
    await tell(view("a", {}));
    expect(story().table).not.toBeNull();
    await tell(view("a", { score: [15, 9], result: { winner: 0 } }));
    sit({ id: "b", tier: "neighborhood", kind: "match", rival: 2 });
    await tell(view("b", { score: [7, 3], ended: { reason: "forfeit", seat: 0, winners: [1] } }));
    const mine = story().leagues.neighborhood!.matches.filter((m) => m.a === 0);
    // Given up at 7 to 3, the rival gets all of theirs.
    expect(mine).toEqual([
      { a: 0, b: 1, leg: 0, won: [1, 0], points: [15, 9] },
      { a: 0, b: 2, leg: 0, won: [0, 1], points: [7, 15] },
    ]);
  });

  it("is looked for when the player comes back without it", async () => {
    const answer = (res: object) => vi.spyOn(api, "GET").mockResolvedValue(res as never);
    expect(await lookBack()).toBeNull();
    startLeague("neighborhood", 5);
    sit({ id: "a", tier: "neighborhood", kind: "match", rival: 1 });
    vi.spyOn(api, "GET").mockRejectedValue(new Error("offline"));
    expect(await lookBack()).toBe("open");
    answer({ data: view("a", {}), response: { status: 200 } });
    expect(await lookBack()).toBe("open");
    answer({
      data: view("a", { score: [15, 9], result: { winner: 0 } }),
      response: { status: 200 },
    });
    expect(await lookBack()).toBe("ended");
    sit({ id: "b", tier: "neighborhood", kind: "match", rival: 2 });
    answer({ error: {}, response: { status: 404 } });
    expect(await lookBack()).toBe("gone");
    expect(nextIn("neighborhood")).toMatchObject({ rival: 3 });
    expect(story().leagues.neighborhood!.matches).toContainEqual({
      a: 0,
      b: 2,
      leg: 0,
      won: [0, 1],
      points: [0, 15],
    });
  });
});

describe("the trips and the rests", () => {
  const switches = flags as Flags;
  const MINUTE = 60_000;
  beforeEach(() => {
    switches.shop = true;
    vi.useFakeTimers({ toFake: ["Date"], now: 1_000_000 });
    setStory({ hero: "rookie" });
    emptyPurse();
  });
  afterEach(() => {
    switches.shop = false;
    vi.useRealTimers();
    emptyPurse();
  });
  it("don't make anybody wait to start the story", () => {
    startLeague("neighborhood", 1);
    expect(waitLeft("neighborhood")).toBe(0);
  });

  it("begin when a match ends, and run by themselves", async () => {
    startLeague("neighborhood", 1);
    await play("neighborhood", true);
    expect(waitLeft("neighborhood")).toBe(TIERS.neighborhood.trip * MINUTE);
    vi.setSystemTime(1_000_000 + 40_000);
    expect(waitLeft("neighborhood")).toBe(TIERS.neighborhood.trip * MINUTE - 40_000);
    vi.setSystemTime(1_000_000 + 10 * MINUTE);
    expect(waitLeft("neighborhood")).toBe(0);
  });

  it("are never longer for a clock that was moved back", async () => {
    startLeague("neighborhood", 1);
    await play("neighborhood", true);
    vi.setSystemTime(0);
    expect(waitLeft("neighborhood")).toBe(TIERS.neighborhood.trip * MINUTE);
  });

  it("are not between two matches against the same rival", async () => {
    setStory({ hero: "rookie", won: ["neighborhood", "provincial"] });
    startLeague("national", 1);
    for (let i = 0; i < 2; i++) {
      await play("national", true);
      expect(waitLeft("national")).toBe(0);
    }
    await play("national", true);
    expect(waitLeft("national")).toBe(TIERS.national.trip * MINUTE);
  });

  it("come before a league, whether it is the next one or the same again", async () => {
    startLeague("neighborhood", 1);
    for (let round = 0; round < 6; round++) await play("neighborhood", true);
    expect(story().won).toEqual(["neighborhood"]);
    expect(waitLeft("neighborhood")).toBe(TIERS.neighborhood.rest * MINUTE);
    expect(waitLeft("provincial")).toBe(TIERS.provincial.rest * MINUTE);
  });

  it("come before starting over halfway too", async () => {
    startLeague("neighborhood", 1);
    await play("neighborhood", false);
    startLeague("neighborhood", 2);
    expect(waitLeft("neighborhood")).toBe(TIERS.neighborhood.rest * MINUTE);
  });

  it("cost two matchsticks for each minute left before a league", async () => {
    startLeague("neighborhood", 1);
    for (let round = 0; round < 6; round++) await play("neighborhood", true);
    vi.setSystemTime(1_000_000 + 90_000);
    expect(skipPrice("provincial", waitLeft("provincial"))).toBe(480);
    addMatchsticks(479 - purse.matchsticks);
    expect(await skipWait("provincial")).toBe(false);
    expect(waitLeft("provincial")).toBeGreaterThan(0);
    addMatchsticks(2);
    expect(await skipWait("provincial")).toBe(true);
    expect(purse.matchsticks).toBe(1);
    expect(waitLeft("provincial")).toBe(0);
  });

  it("cost twenty matchsticks for each minute left of a trip, and less as it goes by", async () => {
    setStory({ hero: "rookie", won: ["neighborhood", "provincial"] });
    startLeague("national", 1);
    for (let i = 0; i < 3; i++) await play("national", true);
    expect(isTravelling("national")).toBe(true);
    expect(skipPrice("national", waitLeft("national"))).toBe(600);
    vi.setSystemTime(Date.now() + 29.6 * MINUTE);
    expect(skipPrice("national", waitLeft("national"))).toBe(10);
  });

  it("are not between the rivals of a league played in one place", async () => {
    setStory({ hero: "rookie", won: ["neighborhood", "provincial", "national"] });
    for (const tier of ["provincial", "world"] as const) {
      startLeague(tier, 1);
      await play(tier, true);
      expect(waitLeft(tier), tier).toBe(0);
    }
  });

  it("are over for whoever has Ignitro full, and back if it is refunded", async () => {
    startLeague("neighborhood", 1);
    await play("neighborhood", true);
    setPaid([FULL]);
    expect(waitLeft("neighborhood")).toBe(0);
    setPaid([]);
    expect(waitLeft("neighborhood")).toBe(TIERS.neighborhood.trip * MINUTE);
  });

  it("are only where there are matchsticks", async () => {
    startLeague("neighborhood", 1);
    await play("neighborhood", true);
    switches.shop = false;
    expect(waitLeft("neighborhood")).toBe(0);
  });
});

describe("the two pupils", () => {
  it("dress for the last league they won", () => {
    setStory({ hero: "novice" });
    expect(look()).toBe("novice");
    setStory({ hero: "novice", won: ["neighborhood", "provincial"] });
    expect(look()).toBe("novice_provincial");
  });

  it("meet each other first", () => {
    setStory({ hero: "rookie" });
    expect(tierOf("neighborhood").rivals[0]).toMatchObject({
      character: "novice",
    });
    setStory({ hero: "novice" });
    expect(tierOf("neighborhood").rivals[0]).toMatchObject({
      character: "rookie",
    });
    expect(tierOf("world")).toEqual(TIERS.world);
  });
});
