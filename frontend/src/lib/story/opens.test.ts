import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ROSTER } from "$lib/bots/roster";
import { TEAM_CHAMPION, TEAM_CORES, TEAM_LAYERS, TEAM_NET_KEYS, teamKey } from "$lib/bots/teams";
import { flags, type Flags } from "$lib/flags";
import { everyStyleOpen, keeperOf, localIsOpen, openedBy } from "./opens";
import {
  chooseHero,
  finish,
  newlyBested,
  parseStory,
  readComic,
  setStory,
  sit,
  startLeague,
  story,
  taught,
} from "./story.svelte";
import { TIER_IDS } from "./tiers";

const switches = flags as Flags;
beforeEach(() => {
  switches.story = true;
  setStory({ hero: "rookie" });
});
afterEach(() => {
  switches.story = false;
});

const open = () => ROSTER.filter(({ key }) => !keeperOf(`rated:${key}`)).map(({ key }) => key);

async function match(tier: (typeof TIER_IDS)[number], rival: number, points: [number, number]) {
  sit({ id: "a", tier, kind: "match", rival });
  await finish("a", points);
}

describe("the bots the story opens", () => {
  it("are all open where there is no story", () => {
    switches.story = false;
    expect(open()).toHaveLength(ROSTER.length);
    expect(localIsOpen()).toBe(true);
  });

  it("start with the two easy ones, and grow with each rival beaten", async () => {
    expect(open().sort()).toEqual(["envido-lover", "random"]);
    expect(keeperOf("rated:maniac")?.character).toBe("sparkle");
    startLeague("neighborhood", 1);
    await match("neighborhood", 2, [9, 15]);
    expect(open()).not.toContain("maniac");
    expect(newlyBested()).toBeNull();
    await match("neighborhood", 2, [15, 9]);
    expect(open()).toContain("maniac");
    expect(openedBy(newlyBested()!)).toEqual(["maniac"]);
    // Beaten again, it opens nothing new; and it stays open.
    await match("neighborhood", 2, [15, 9]);
    expect(newlyBested()).toBeNull();
    expect(parseStory(localStorage.getItem("story")).bested).toEqual(story().bested);
  });

  it("open with their league too, whoever was beaten in it", () => {
    setStory({ hero: "rookie", won: ["neighborhood"] });
    expect(open()).toEqual(expect.arrayContaining(["maniac", "deep-32-long~50"]));
    expect(open()).not.toContain("deep-32-long~25");
  });

  it("are every bot, once the story is over", () => {
    setStory({ hero: "rookie", won: [...TIER_IDS] });
    expect(open()).toHaveLength(ROSTER.length);
    expect(everyStyleOpen()).toBe(true);
  });

  it("each have a rival, at a table with partners too", () => {
    const styles = TEAM_CORES.flatMap((c) => TEAM_LAYERS.map((l) => teamKey(c.key, l.key)));
    const shut = [
      ...ROSTER.map((b) => `rated:${b.key}`),
      ...TEAM_CHAMPION.levels.map((l) => l.key),
      ...TEAM_NET_KEYS,
      ...styles,
    ].filter((choice) => !keeperOf(choice));
    expect(shut.every((choice) => /envido-lover|random/.test(choice))).toBe(true);
    expect(keeperOf("team:champion~50")?.character).toBe("quarry");
    expect(keeperOf("team:champion")?.character).toBe("shark_world");
    expect(keeperOf("preset:cautious")?.character).toBe("minstrel");
  });
});

describe("Partida local", () => {
  it("opens after Rock's lesson and the comics around it", () => {
    setStory({});
    expect(localIsOpen()).toBe(false);
    chooseHero("rookie");
    readComic("opening");
    expect(localIsOpen()).toBe(false);
    taught();
    expect(localIsOpen()).toBe(false);
    readComic("teacher");
    expect(localIsOpen()).toBe(true);
  });

  it("opens at once for who has no comics yet", () => {
    setStory({ hero: "novice" });
    expect(localIsOpen()).toBe(true);
  });
});
