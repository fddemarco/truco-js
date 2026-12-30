import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView } from "$lib/api/client";
import { api } from "$lib/api/client";
import { flags, type Flags } from "$lib/flags";
import { profile } from "$lib/profile.svelte";
import { DEFAULT_SCORING } from "$lib/scoring";
import { FULL } from "$lib/shop/products";
import { addFosforos, emptyPurse, purse, setPaid } from "$lib/shop/purse.svelte";
import { createTable } from "$lib/table/create";
import { deal, leagueOf, lookBack, scoringFor, tell } from "./partido";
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
    for (let i = 0; i < 6; i++) await play("barrial", true);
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
    for (let i = 0; i < 6; i++) await play("barrial", false);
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

  it("has a series against the world champion once the Mundial is won", async () => {
    startSeries("mundial");
    expect(seriesState("mundial")).toBe("locked");
    setStory({ won: [...TIER_IDS] });
    expect(seriesState("mundial")).toBe("playing");
    for (let i = 0; i < 5; i++) await series("mundial", true);
    for (let i = 0; i < 6; i++) await series("mundial", false);
    expect(seriesState("mundial")).toBe("lost");
    expect(story().beaten).toEqual([]);
    startSeries("mundial");
    for (let i = 0; i < 6; i++) await series("mundial", true);
    expect(seriesState("mundial")).toBe("won");
    expect(story().beaten).toEqual(["mundial"]);
    startSeries("mundial");
    expect(story().beaten).toEqual(["mundial"]);
  });

  it("has no series after the other leagues, even one that was halfway", () => {
    setStory({ won: ["barrial"] });
    startSeries("barrial");
    expect([seriesState("barrial"), story().series]).toEqual(["locked", {}]);
    const table = { id: "local.x", tier: "barrial", kind: "series", rival: 3 };
    const old = { won: ["barrial"], series: { barrial: [1, 0] }, table };
    expect(parseStory(JSON.stringify(old))).toMatchObject({ series: {}, table: null });
  });

  it("is read back as it was kept", async () => {
    chooseHero("novato");
    startLeague("barrial", 5);
    await play("barrial", true);
    sit({ id: "local.x", tier: "barrial", kind: "match", rival: 2 });
    expect(parseStory(localStorage.getItem("story"))).toEqual(story());
  });

  it("goes on as Novato for whoever began as Novata, with all they won", () => {
    const switches = flags as Flags;
    const raw = JSON.stringify({ ...story(), hero: "novata", won: ["barrial"], bested: ["pupil"] });
    expect(parseStory(raw)).toMatchObject({ hero: "novato", won: ["barrial"], bested: ["pupil"] });
    switches.novataStory = true;
    expect(parseStory(raw).hero).toBe("novata");
    switches.novataStory = false;
  });

  it("leaves out what it can't read, and keeps the rest", () => {
    const raw = {
      hero: "roca",
      won: ["barrial", "galaxia"],
      beaten: 3,
      bested: ["chispita", "nobody"],
      leagues: { barrial: { seed: 1, matches: "x" }, provincial: null },
      series: { barrial: [1, 1], mundial: [6, 6] },
      table: { id: "local.x", tier: "barrial", kind: "match", rival: 0 },
      waits: {
        barrial: { from: "x", minutes: 1 },
        nacional: null,
        mundial: { from: 5, minutes: 20 },
      },
    };
    expect(parseStory(JSON.stringify(raw))).toEqual({
      hero: null,
      won: ["barrial"],
      beaten: [],
      leagues: {},
      series: {},
      table: null,
      waits: { mundial: { from: 5, minutes: 20 } },
      bested: ["chispita"],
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
    expect(bots).toEqual({ 1: "codicioso~50" });
    expect(body).toMatchObject({
      mode: "strict",
      format: "pica_pica",
      team_names: ["Ana", "Cometa"],
      seats: [{ kind: "human" }, { name: "Cometa", client_bot: "codicioso~50" }],
      scoring: { target: 40, flor: true, early_mazo: 2 },
    });
    expect(leagueOf("local.n")).toBe("/truco/story/nacional");
    // While it isn't over, there is no other.
    expect(await deal("mundial", "series", 8)).toEqual({ path: "/play/local.n" });
    expect(createTable).toHaveBeenCalledTimes(1);
  });

  it("isn't on the table when it couldn't be dealt", async () => {
    vi.mocked(createTable).mockResolvedValue({ error: "no" });
    expect(await deal("barrial", "match", 1)).toEqual({ error: "no" });
    expect(story().table).toBeNull();
  });

  it("goes by the reglamento in a tie-break and against the champion", () => {
    const [chispa] = TIERS.nacional.rivals;
    expect(scoringFor("nacional", "match", chispa)).toMatchObject({ falta: "partido", target: 30 });
    expect(scoringFor("nacional", "playoff", chispa)).toEqual(DEFAULT_SCORING);
    const tiburon = TIERS.mundial.rivals[7];
    expect(scoringFor("mundial", "series", tiburon, "bonaerense")).toEqual(DEFAULT_SCORING);
  });

  it("goes by a version drawn for it in the Mundial, and another in the second leg", async () => {
    setStory({ won: ["barrial", "provincial", "nacional"] });
    const drawn = (seed: number, leg: number) => versionFor(TIERS.mundial, 1, leg, seed);
    let seed = 0;
    while (drawn(seed, 0) !== "bonaerense" || drawn(seed, 1) !== "mendocino") seed++;
    startLeague("mundial", seed);
    vi.mocked(createTable).mockClear().mockResolvedValue({ id: "local.m" });
    await deal("mundial", "match", 1);
    expect(vi.mocked(createTable).mock.calls[0][0].body).toMatchObject({
      scoring: { target: 40, flor: true },
    });
    await finish("local.m", [40, 3]);
    expect(versionIn("mundial", 1)).toBe("mendocino");
    for (let i = 1; i < 8; i++) await play("mundial", true);
    expect(nextIn("mundial")).toMatchObject({ rival: 1, leg: 1 });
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
      { a: 0, b: 1, leg: 0, won: [1, 0], points: [15, 9] },
      { a: 0, b: 2, leg: 0, won: [0, 1], points: [7, 15] },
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
    setStory({ hero: "novato" });
    emptyPurse();
  });
  afterEach(() => {
    switches.shop = false;
    vi.useRealTimers();
    emptyPurse();
  });
  it("don't make anybody wait to start the story", () => {
    startLeague("barrial", 1);
    expect(waitLeft("barrial")).toBe(0);
  });

  it("begin when a partido ends, and run by themselves", async () => {
    startLeague("barrial", 1);
    await play("barrial", true);
    expect(waitLeft("barrial")).toBe(TIERS.barrial.trip * MINUTE);
    vi.setSystemTime(1_000_000 + 40_000);
    expect(waitLeft("barrial")).toBe(TIERS.barrial.trip * MINUTE - 40_000);
    vi.setSystemTime(1_000_000 + 10 * MINUTE);
    expect(waitLeft("barrial")).toBe(0);
  });

  it("are never longer for a clock that was moved back", async () => {
    startLeague("barrial", 1);
    await play("barrial", true);
    vi.setSystemTime(0);
    expect(waitLeft("barrial")).toBe(TIERS.barrial.trip * MINUTE);
  });

  it("are not between two partidos against the same rival", async () => {
    setStory({ hero: "novato", won: ["barrial", "provincial"] });
    startLeague("nacional", 1);
    for (let i = 0; i < 2; i++) {
      await play("nacional", true);
      expect(waitLeft("nacional")).toBe(0);
    }
    await play("nacional", true);
    expect(waitLeft("nacional")).toBe(TIERS.nacional.trip * MINUTE);
  });

  it("come before a league, whether it is the next one or the same again", async () => {
    startLeague("barrial", 1);
    for (let round = 0; round < 6; round++) await play("barrial", true);
    expect(story().won).toEqual(["barrial"]);
    expect(waitLeft("barrial")).toBe(TIERS.barrial.rest * MINUTE);
    expect(waitLeft("provincial")).toBe(TIERS.provincial.rest * MINUTE);
  });

  it("come before starting over halfway too", async () => {
    startLeague("barrial", 1);
    await play("barrial", false);
    startLeague("barrial", 2);
    expect(waitLeft("barrial")).toBe(TIERS.barrial.rest * MINUTE);
  });

  it("cost two fósforos for each minute left before a league", async () => {
    startLeague("barrial", 1);
    for (let round = 0; round < 6; round++) await play("barrial", true);
    vi.setSystemTime(1_000_000 + 90_000);
    expect(skipPrice("provincial", waitLeft("provincial"))).toBe(480);
    addFosforos(479 - purse.fosforos);
    expect(await skipWait("provincial")).toBe(false);
    expect(waitLeft("provincial")).toBeGreaterThan(0);
    addFosforos(2);
    expect(await skipWait("provincial")).toBe(true);
    expect(purse.fosforos).toBe(1);
    expect(waitLeft("provincial")).toBe(0);
  });

  it("cost twenty fósforos for each minute left of a trip, and less as it goes by", async () => {
    setStory({ hero: "novato", won: ["barrial"] });
    startLeague("provincial", 1);
    await play("provincial", true);
    expect(isTravelling("provincial")).toBe(true);
    expect(skipPrice("provincial", waitLeft("provincial"))).toBe(100);
    vi.setSystemTime(Date.now() + 4.6 * MINUTE);
    expect(skipPrice("provincial", waitLeft("provincial"))).toBe(10);
  });

  it("are over for whoever has Ignitro completo, and back if it is refunded", async () => {
    startLeague("barrial", 1);
    await play("barrial", true);
    setPaid([FULL]);
    expect(waitLeft("barrial")).toBe(0);
    setPaid([]);
    expect(waitLeft("barrial")).toBe(TIERS.barrial.trip * MINUTE);
  });

  it("are only where there are fósforos", async () => {
    startLeague("barrial", 1);
    await play("barrial", true);
    switches.shop = false;
    expect(waitLeft("barrial")).toBe(0);
  });
});

describe("the two pupils", () => {
  it("dress for the last league they won", () => {
    setStory({ hero: "novata" });
    expect(look()).toBe("novata");
    setStory({ hero: "novata", won: ["barrial", "provincial"] });
    expect(look()).toBe("novata_provincial");
  });

  it("meet each other first", () => {
    setStory({ hero: "novato" });
    expect(tierOf("barrial").rivals[0]).toMatchObject({
      name: "Novata",
      character: "novata",
    });
    setStory({ hero: "novata" });
    expect(tierOf("barrial").rivals[0]).toMatchObject({
      name: "Novato",
      character: "novato",
    });
    expect(tierOf("mundial")).toEqual(TIERS.mundial);
  });
});
