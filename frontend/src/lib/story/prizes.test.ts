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
    expect(isWon("sparkle")).toBe(false);
    setStory({ won: ["neighborhood"] });
    expect(isWon("sparkle")).toBe(true);
    expect(isWon("novice_neighborhood")).toBe(true);
    expect(isWon("minstrel")).toBe(false);
    expect(isWon("quarry")).toBe(true);
    setStory({ won: [...TIER_IDS] });
    expect(isWon("barracuda")).toBe(true);
    expect(isWon("shark_world")).toBe(false);
    setStory({ won: [...TIER_IDS], beaten: ["world"] });
    expect(isWon("shark_world")).toBe(true);
  });

  it("gives Rock as he was only for beating him", () => {
    setStory({ won: [...TIER_IDS], beaten: [...TIER_IDS] });
    expect(isWon(SECRET)).toBe(false);
    setStory({ final: true });
    expect(isWon(SECRET)).toBe(true);
  });
});
