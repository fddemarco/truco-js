import { describe, expect, it } from "vitest";
import { ROSTER } from "./roster";
import { TEAM_CORES, TEAM_LAYERS, teamSpec } from "./teams";
import { dicePool, drawBots, drawCharacters } from "./dice";
import { Rng } from "./sim/rng";

const seeded = (seed: number) => {
  const rng = new Rng(seed);
  return () => rng.next();
};

describe("the setup page's dice", () => {
  it("draws from the whole rated roster, the RL champion included, but no random player", () => {
    const pool = dicePool("rated", []);
    expect(pool).toContain("rated:rl-derecho-2-clutch");
    expect(pool).not.toContain("rated:random");
    expect(pool).toHaveLength(ROSTER.length - 1);
  });

  it("draws from every fair team bot, each a playable combination", () => {
    const pool = dicePool("team", []);
    const cores = TEAM_CORES.filter((c) => c.key !== "random").length;
    expect(pool).toHaveLength(cores * TEAM_LAYERS.length);
    expect(pool.every((key) => teamSpec(key) !== null)).toBe(true);
    expect(pool.some((key) => key.includes("random"))).toBe(false);
  });

  it("draws from the classic presets elsewhere", () => {
    expect(dicePool("classic", ["prolijo", "mentiroso"])).toEqual([
      "preset:prolijo",
      "preset:mentiroso",
    ]);
  });

  it("draws only for bot seats, and differently each roll", () => {
    const pool = dicePool("rated", []);
    const rolls = Array.from({ length: 40 }, (_, seed) =>
      drawBots([false, true], pool, false, seeded(seed)),
    );
    for (const [human, bot] of rolls) {
      expect(human).toBeNull();
      expect(pool).toContain(bot);
    }
    expect(new Set(rolls.map((r) => r[1])).size).toBeGreaterThan(5);
  });

  it("gives partners one draw in a team format, and each team its own", () => {
    const pool = dicePool("team", []);
    const seats = [false, true, true, true, true, true];
    const rolls = Array.from({ length: 20 }, (_, seed) =>
      drawBots(seats, pool, true, seeded(seed)),
    );
    for (const s of rolls) {
      expect(s[2]).toBe(s[4]);
      expect(s[1]).toBe(s[3]);
      expect(s[3]).toBe(s[5]);
    }
    expect(rolls.some((s) => s[1] !== s[2])).toBe(true);
  });

  it("falls back to the default preset when nothing can be drawn", () => {
    expect(drawBots([true], [], false)).toEqual(["preset:prolijo"]);
  });

  it("draws different characters, at most as many as are free", () => {
    const rolls = Array.from({ length: 20 }, (_, seed) =>
      drawCharacters(["a", "b", "c", "d"], 3, seeded(seed)),
    );
    for (const r of rolls) expect(new Set(r).size).toBe(3);
    expect(new Set(rolls.map((r) => r.join())).size).toBeGreaterThan(3);
    expect(drawCharacters(["a"], 3)).toEqual(["a"]);
  });
});
