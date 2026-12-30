// @vitest-environment node
import { describe, expect, it } from "vitest";
import { STORY_CAST } from "$lib/avatar/storyCast";
import { build } from "$lib/bots/bots/index";
import { botSpec } from "$lib/bots/roster";
import { playField } from "./field";
import { due, newLeague, nextFor, PLAYER, withPartido } from "./league";
import { TIER_IDS, TIERS } from "./tiers";

describe("the rivals", () => {
  it.each(TIER_IDS)("each have a bot that plays, and a face of their own (%s)", (id) => {
    const { rivals } = TIERS[id];
    for (const { bot } of rivals) {
      expect(botSpec(bot), bot).toBeDefined();
      expect(bot.length).toBeLessThanOrEqual(40); // the API's `client_bot`
      expect(() => build(botSpec(bot)!)).not.toThrow();
    }
    expect(new Set(rivals.map((r) => r.id)).size).toBe(rivals.length);
    expect(new Set(rivals.map((r) => r.character)).size).toBe(rivals.length);
    expect(rivals.every((r) => r.character in STORY_CAST)).toBe(true);
  });

  it("make a beginner's mistakes at their levels, and never move at random", () => {
    expect(botSpec("mentiroso~50")).toMatchObject({
      family: "beginner",
      params: { misjudge: 0.5 },
    });
    expect(botSpec("deep-32-long~5")).toMatchObject({ params: { forget: "score" } });
    for (const id of TIER_IDS)
      for (const { bot } of TIERS[id].rivals)
        expect(JSON.stringify(botSpec(bot)), bot).not.toMatch(/noisy|epsilon/);
    expect(botSpec("nobody~50")).toBeUndefined();
    expect(botSpec("nobody")).toBeUndefined();
  });
});

describe("the partidos between rivals", () => {
  it.each(TIER_IDS)("are played to the end of the league, always the same (%s)", async (id) => {
    const tier = TIERS[id];
    const run = async () => {
      let league = newLeague(tier, 3);
      for (;;) {
        const next = nextFor(tier, league);
        if (next?.kind !== "match" && next?.kind !== "playoff") return { league, next };
        const { rival: b, leg, kind } = next;
        const match = { a: PLAYER, b, leg, playoff: kind === "playoff" };
        league = await playField(tier, withPartido(league, match, [30, 20]));
        expect(due(tier, league)).toEqual([]);
      }
    };
    const { league, next } = await run();
    expect(next).toEqual({ kind: "won" });
    expect((await run()).league).toEqual(league);
  });
});
