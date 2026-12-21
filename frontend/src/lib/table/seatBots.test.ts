import { afterEach, describe, expect, it, vi } from "vitest";

const get = vi.fn();
vi.mock("$lib/api/client", () => ({ api: { GET: (...a: unknown[]) => get(...a) } }));

import { SeatBots } from "./seatBots";
import { rosterGroups, parseChoice, type Roster } from "./roster";
import { saveHostedBots } from "./storage";
import type { TableView } from "./types";

const view = (to_act: number | null, me: number | null = null) =>
  ({ id: "g1", started: true, to_act, me, version: 1 }) as unknown as TableView;

afterEach(() => {
  get.mockReset();
  localStorage.clear();
});

describe("the bots this browser plays at a table", () => {
  it("play each of our bots' turns from its own view, then stop at anyone else's", async () => {
    saveHostedBots("g1", { 1: { token: "t1", name: "heur" }, 2: { token: "t2", name: "pimc" } });
    get.mockImplementation((_path, init) => {
      const token = init.params.header["X-Seat-Token"];
      return Promise.resolve({ data: view(token === "t1" ? 1 : 2, token === "t1" ? 1 : 2) });
    });
    const played: [number | null | undefined, string][] = [];
    const player = vi.fn(async (v: TableView, bot: { name: string }) => {
      played.push([v.me, bot.name]);
      return view(v.me === 1 ? 2 : 0);
    });
    const bots = SeatBots.hosted("g1", async () => player)!;
    expect(await bots.drive(view(0))).toBe(false); // a person's turn
    expect(await bots.drive(view(1))).toBe(true);
    expect(played).toEqual([
      [1, "heur"],
      [2, "pimc"],
    ]);
  });

  it("play on from the view their move answered while the turn stays theirs", async () => {
    saveHostedBots("g1", { 1: { token: "t1", name: "heur" } });
    get.mockResolvedValue({ data: view(1, 1) });
    const drew = { ...view(1, 1), version: 2 } as TableView;
    const player = vi.fn().mockResolvedValueOnce(drew).mockResolvedValueOnce(view(0, 1));
    expect(await SeatBots.hosted("g1", async () => player)!.drive(view(1))).toBe(true);
    expect(player.mock.calls.map(([v]) => v.version)).toEqual([1, 2]);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("are none in a game this browser didn't create with bots", () => {
    expect(SeatBots.hosted("g2", async () => vi.fn())).toBeNull();
  });

  it("send nothing when the seat's view says the turn moved on", async () => {
    saveHostedBots("g1", { 1: { token: "t1", name: "heur" } });
    get.mockResolvedValue({ data: view(0, 1) });
    const player = vi.fn();
    expect(await SeatBots.hosted("g1", async () => player)!.drive(view(1))).toBe(false);
    expect(player).not.toHaveBeenCalled();
  });
});

describe("a game's rated bots for its setup page", () => {
  const roster: Roster = {
    units: 10,
    bots: [
      { name: "pimc", spec: { family: "pimc" }, elo: 1500, error: 9, tier: "high" },
      { name: "dificil", spec: { family: "greedy" }, elo: 1300, error: 9, tier: "high" },
      { name: "facil", spec: { family: "random" }, elo: 1000, error: 9, tier: "low" },
      { name: "heur-x", spec: { family: "heur" }, elo: 1400, error: 9, tier: "high" },
    ],
  };

  it("group the server's levels and the offered browser bots by their gap to the best", () => {
    const groups = rosterGroups(
      roster,
      ["facil", "normal", "dificil"],
      ["pimc", "heur-x", "gone"],
      (n) => n,
    );
    expect(groups.map((g) => g.bots.map((b) => b.value))).toEqual([
      ["bot:pimc", "bot:heur-x"],
      ["level:dificil"],
      ["level:facil", "level:normal"],
    ]);
    expect(groups[0].bots[0]).toMatchObject({ elo: 1500, browser: true });
  });

  it("tell a server level from a browser bot", () => {
    expect(parseChoice("level:normal")).toEqual({ level: "normal" });
    expect(parseChoice("bot:pimc")).toEqual({ bot: "pimc" });
  });
});
