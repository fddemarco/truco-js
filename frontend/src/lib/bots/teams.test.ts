import { beforeEach, describe, expect, it } from "vitest";
import {
  daysLeft,
  deleteTeamBot,
  loadTeamBots,
  saveTeamBot,
  TEAM_BOTS_KEEP_MS,
  TEAM_CHAMPION,
  TEAM_CORES,
  TEAM_LAYERS,
  teamChampion,
  teamKey,
  teamPicks,
  teamRating,
  teamSpec,
  buildTeamBot,
} from "./teams.ts";

import { ROSTER } from "./roster.ts";
import { TITLES } from "./titles.ts";

const DAY = 24 * 3600 * 1000;

describe("team bots at the table", () => {
  beforeEach(() => localStorage.clear());

  it("build every core with every seña layer offered", () => {
    for (const c of TEAM_CORES)
      for (const l of TEAM_LAYERS) expect(buildTeamBot(teamKey(c.key, l.key))).not.toBeNull();
  });

  it("have the trained net as the strongest at every table, each level weaker than the last", () => {
    for (const format of ["parejas", "redonda"] as const) {
      expect(teamPicks(format)[0].key).toBe(teamChampion());
      const elos = TEAM_CHAMPION.levels.map((l) => teamRating(l.key, format)!.elo);
      expect(elos).toEqual([...elos].sort((a, b) => b - a));
    }
  });

  it("give the champion's levels one title each, the higher the stronger, at every table", () => {
    const order = Object.keys(TITLES);
    const ranks = TEAM_CHAMPION.levels.map((l) => order.indexOf(l.title));
    expect(ranks).toEqual([...new Set(ranks)].sort((a, b) => b - a));
    expect(ROSTER.flatMap((b) => b.title ?? [])).toEqual(TEAM_CHAMPION.levels.map((l) => l.title));
    expect(TEAM_CHAMPION.levels[0].title).toBe("mundial");
  });

  it("refuse the lab's unfair bots: oracle, planner, codes and cliques", () => {
    for (const layer of ["oracle", "clique", "coded", "trickster"])
      expect(teamSpec(teamKey("sheriff", layer))).toBeNull();
    expect(teamSpec("team:planner@live")).toBeNull();
    expect(teamSpec("rl-maniac2-mem")).toBeNull();
  });

  it("keep a saved bot 30 days after its last save, no more", () => {
    const t0 = 1_000_000_000_000;
    const a = saveTeamBot({ name: "A", core: "sheriff", layer: "live" }, t0);
    saveTeamBot({ name: "B", core: "prolijo", layer: "alone" }, t0 + 10 * DAY);
    expect(loadTeamBots(t0 + 20 * DAY).map((b) => b.name)).toEqual(["B", "A"]);
    expect(daysLeft(a, t0 + 20 * DAY)).toBe(10);
    // A is gone after 30 days, and dropped from storage too.
    expect(loadTeamBots(t0 + 30 * DAY).map((b) => b.name)).toEqual(["B"]);
    expect(JSON.parse(localStorage.getItem("teamBots")!)).toHaveLength(1);
    // Saving again starts its 30 days over.
    const b = loadTeamBots(t0 + 30 * DAY)[0];
    saveTeamBot({ ...b, name: "B2" }, t0 + 35 * DAY);
    expect(loadTeamBots(t0 + 35 * DAY + TEAM_BOTS_KEEP_MS - DAY)).toHaveLength(1);
    expect(loadTeamBots(t0 + 35 * DAY + TEAM_BOTS_KEEP_MS)).toHaveLength(0);
  });

  it("edit and delete saved bots, and ignore what isn't one", () => {
    const now = Date.now();
    const a = saveTeamBot({ name: " Mine ", core: "sheriff", layer: "socio" }, now);
    expect(a.name).toBe("Mine");
    saveTeamBot({ id: a.id, name: "Mine", core: "caller", layer: "live" }, now);
    expect(loadTeamBots(now)).toMatchObject([{ id: a.id, core: "caller", layer: "live" }]);
    deleteTeamBot(a.id, now);
    expect(loadTeamBots(now)).toEqual([]);
    localStorage.setItem(
      "teamBots",
      JSON.stringify([{ id: "x", name: "x", core: "sheriff", layer: "oracle", at: now }]),
    );
    expect(loadTeamBots(now)).toEqual([]);
    // An unknown marker makes the entry invalid; a known one is kept.
    const at = now;
    const entry = { id: "y", name: "y", core: "sheriff", layer: "live", at };
    localStorage.setItem("teamBots", JSON.stringify([{ ...entry, marker: "nope" }]));
    expect(loadTeamBots(now)).toEqual([]);
    localStorage.setItem("teamBots", JSON.stringify([{ ...entry, marker: "sol" }]));
    expect(loadTeamBots(now)[0].marker).toBe("sol");
    localStorage.setItem("teamBots", "not json");
    expect(loadTeamBots(now)).toEqual([]);
  });
});
