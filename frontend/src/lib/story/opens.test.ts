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
  setStory({ hero: "novato" });
});
afterEach(() => {
  switches.story = false;
});

const open = () => ROSTER.filter(({ key }) => !keeperOf(`rated:${key}`)).map(({ key }) => key);

async function partido(tier: (typeof TIER_IDS)[number], rival: number, points: [number, number]) {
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
    expect(open().sort()).toEqual(["envidioso", "random"]);
    expect(keeperOf("rated:maniac")?.name).toBe("Chispita");
    startLeague("barrial", 1);
    await partido("barrial", 2, [9, 15]);
    expect(open()).not.toContain("maniac");
    expect(newlyBested()).toBeNull();
    await partido("barrial", 2, [15, 9]);
    expect(open()).toContain("maniac");
    expect(openedBy(newlyBested()!)).toEqual(["maniac"]);
    // Beaten again, it opens nothing new; and it stays open.
    await partido("barrial", 2, [15, 9]);
    expect(newlyBested()).toBeNull();
    expect(parseStory(localStorage.getItem("story")).bested).toEqual(story().bested);
  });

  it("open with their league too, whoever was beaten in it", () => {
    setStory({ hero: "novato", won: ["barrial"] });
    expect(open()).toEqual(expect.arrayContaining(["maniac", "deep-32-long~50"]));
    expect(open()).not.toContain("deep-32-long~25");
  });

  it("are every bot, once the story is over", () => {
    setStory({ hero: "novato", won: [...TIER_IDS] });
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
    expect(shut.every((choice) => /envidioso|random/.test(choice))).toBe(true);
    expect(keeperOf("team:champion~50")?.name).toBe("Cantera");
    expect(keeperOf("team:champion")?.name).toBe("Tiburón");
    expect(keeperOf("preset:cauteloso")?.name).toBe("Payador");
  });
});

describe("Partida local", () => {
  it("opens after Roca's lesson and the comics around it", () => {
    setStory({});
    expect(localIsOpen()).toBe(false);
    chooseHero("novato");
    readComic("opening");
    expect(localIsOpen()).toBe(false);
    taught();
    expect(localIsOpen()).toBe(false);
    readComic("teacher");
    expect(localIsOpen()).toBe(true);
  });

  it("opens at once for who has no comics yet", () => {
    setStory({ hero: "novata" });
    expect(localIsOpen()).toBe(true);
  });
});
