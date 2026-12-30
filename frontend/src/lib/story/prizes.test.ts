import { beforeEach, describe, expect, it } from "vitest";
import { CHARACTERS } from "$lib/avatar/avatar";
import { STORY_CHARACTERS } from "$lib/avatar/storyCast";
import { leaguePrizes, prizeOf, SECRET } from "./prizes";
import { isWon, setStory } from "./story.svelte";
import { championOf, TIER_IDS, TIERS } from "./tiers";

beforeEach(() => setStory({}));

describe("what the story gives", () => {
  it("is every avatar of its own, once each", () => {
    const given = TIER_IDS.flatMap((id) => [
      ...leaguePrizes(id),
      ...(championOf(TIERS[id]) ? [championOf(TIERS[id])!.character] : []),
    ]);
    expect([...given, SECRET].sort()).toEqual([...STORY_CHARACTERS].sort());
  });

  it("leaves everybody's avatars free", () => {
    for (const c of CHARACTERS) {
      expect(prizeOf(c), c).toBeNull();
      expect(isWon(c), c).toBe(true);
    }
  });

  it("comes with the league, and the world champion with their series", () => {
    expect(isWon("chispita")).toBe(false);
    setStory({ won: ["barrial"] });
    expect(isWon("chispita")).toBe(true);
    expect(isWon("novata_barrial")).toBe(true);
    expect(isWon("payador")).toBe(false);
    expect(isWon("cantera")).toBe(true);
    setStory({ won: [...TIER_IDS] });
    expect(isWon("barracuda")).toBe(true);
    expect(isWon("tiburon_mundial")).toBe(false);
    setStory({ won: [...TIER_IDS], beaten: ["mundial"] });
    expect(isWon("tiburon_mundial")).toBe(true);
  });

  it("gives Roca as he was only for beating him", () => {
    setStory({ won: [...TIER_IDS], beaten: [...TIER_IDS] });
    expect(isWon(SECRET)).toBe(false);
    setStory({ final: true });
    expect(isWon(SECRET)).toBe(true);
  });
});
