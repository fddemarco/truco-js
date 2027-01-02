import { afterEach, describe, expect, it, vi } from "vitest";
import type { BotState, GameView } from "$lib/api/client";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("$lib/api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
  errorMessage: () => "Request failed",
}));
vi.mock("$lib/audio.svelte", () => ({ play: vi.fn(), sfxFor: () => null }));

const { decideTeam, HostBots, rebuildTeamTable } = await import("./host");
const { LEVELS } = await import("./levels");
const { CHAMPION, ratedBot } = await import("./roster");
const { Rng } = await import("./sim/rng");
const { buildChampion, championSpec, netSpec } = await import("./teamChampions");
const { championLevel, TEAM_CHAMPION, TEAM_NET_KEYS, teamChampion } = await import("./teams");
const { TrucoSession } = await import("$lib/gameSession.svelte");
const { saveHostedBots, saveToken } = await import("$lib/table/storage");

/** A state no sim deal replays (no hand), so the bot leaves the move to the server. */
const state = (seat: number, to_act: number | null, over: Partial<BotState> = {}) =>
  ({
    seat,
    version: 1,
    target: 30,
    to_act,
    finished: false,
    opener: null,
    score: [0, 0],
    hand: [],
    moves: [],
    points: [0, 0],
    said: [-1, -1],
    legal: to_act === seat ? [seat] : [],
    players: 4,
    seen: [],
    mates: {},
    duel: [],
    falta: 0,
    flor: false,
    next: null,
    ...over,
  }) as BotState;

const bot = (seat: number) => ({ token: `t${seat}`, name: "deep-32-long" });
const sent = (i: number) => POST.mock.calls[i][1];

afterEach(() => {
  GET.mockReset();
  POST.mockReset();
  localStorage.clear();
});

describe("the bots the host's browser plays", () => {
  it("ask for a state only when the last move didn't bring it", async () => {
    const bots = new HostBots("g1", { 1: bot(1), 2: bot(2), 3: bot(3) });
    GET.mockResolvedValueOnce({ data: state(1, 1) });
    POST.mockResolvedValueOnce({ data: state(1, 1) }); // it keeps the turn
    POST.mockResolvedValueOnce({ data: state(1, 2, { next: state(2, 2) }) });
    POST.mockResolvedValueOnce({ data: state(2, 0) });
    expect(await bots.play(1)).toBe(1);
    expect(await bots.play(1)).toBe(2);
    expect(await bots.play(2)).toBe(0);
    expect(GET).toHaveBeenCalledTimes(1);
    expect(sent(1).body.then).toEqual(["t2", "t3"]);
    expect(sent(2).params.header).toEqual({ "X-Seat-Token": "t2" });
    expect(sent(0).body.action).toBeNull(); // the server's bot plays it
  });

  it("seat the champion of whatever the hand asks: partners in a full table, a duel alone", async () => {
    // The same seat, at a 2 v 2 table with pica-pica. Seat 1 leads, against 2 across the table.
    const fullTable = { opener: 1, hand: [0, 1, 2], legal: [0, 1, 2, 40, 41, 42, 43, 48, 49] };
    const duel = { ...fullTable, legal: [0, 1, 2, 40, 41, 42, 43, 48], duel: [2, 1], falta: 6 };
    for (const name of [
      "deep-32-long",
      teamChampion(),
      "team:champion~50",
      "team:falta-lover",
      "team:falta-lover~50",
      "team:random@alone",
    ]) {
      const bots = new HostBots("g1", { 1: { token: "t1", name } });
      for (const over of [fullTable, duel]) {
        GET.mockResolvedValueOnce({ data: state(1, 1, { ...over, said: [-1, -1, -1, -1] }) });
        POST.mockResolvedValueOnce({ data: state(1, 2) });
        expect(await bots.play(1)).toBe(2);
        expect(over.legal).toContain(POST.mock.lastCall![1].body.action);
      }
    }
  });

  it("play the net of the table's size, and in a duel the 1 v 1 champion at the same level", () => {
    const [four, six] = [4, 6].map((n) => championSpec("team:champion~10", n)!.params!);
    expect(four.weights).not.toBe(six.weights);
    expect(four).toMatchObject(LEVELS[10]);
    for (const { key } of TEAM_CHAMPION.levels) {
      const solo = ratedBot(key.replace(teamChampion(), CHAMPION.key));
      expect(solo?.title).toBe(championLevel(key)!.title);
    }
  });

  it("play every other net on offer, at both table sizes and at a weaker level", () => {
    for (const key of TEAM_NET_KEYS) {
      const [four, six] = [4, 6].map((n) => netSpec(key, n)!.params!);
      expect(four.weights).not.toBe(six.weights);
      expect(four.weights).not.toBe(championSpec("team:champion", 4)!.params!.weights);
      expect(netSpec(`${key}~50`, 4)!.params).toMatchObject({ ...four, ...LEVELS[50] });
      expect(netSpec(`${key}~51`, 4)).toBeNull();
    }
  });

  it("play a 3 v 3 full table with the champion, signals and all", async () => {
    const legal = [0, 1, 2, 40, 41, 42, 43, 48, 49];
    const over = { players: 6, opener: 1, hand: [0, 1, 2], legal, said: Array(6).fill(-1) };
    const s = state(1, 1, over);
    const net = buildChampion(teamChampion(), 6)!;
    expect(legal).toContain(decideTeam(net, s, new Rng(1)));
  });

  it("play the champion that sees its team's cards while they come, else the one of the signals", async () => {
    const legal = [0, 1, 2, 40, 41, 42, 43, 48, 49];
    const over = { opener: 1, hand: [0, 1, 2], legal, said: [-1, -1, -1, -1] };
    const s = (mates: BotState["mates"]) => state(1, 1, { ...over, mates });
    // Seat 3 holds the ancho of swords; on the sim's table it is dealt that very hand.
    const mates = { 3: [10, 5, 36] };
    const teamTable = rebuildTeamTable(s(mates), new Rng(1))!;
    expect(Array.from(teamTable.hand.slice(9, 12))).toEqual(mates[3]);

    const plays = async (mates: BotState["mates"]) => {
      const bots = new HostBots("g1", { 1: { token: "t1", name: "team:shared" } });
      GET.mockResolvedValueOnce({ data: s(mates) });
      POST.mockResolvedValueOnce({ data: state(1, 2) });
      await bots.play(1);
      return POST.mock.lastCall![1].body.action;
    };
    const net = (key: string, st: BotState) => decideTeam(buildChampion(key, 4)!, st, new Rng(1));
    expect(await plays(mates)).toBe(net("team:shared", s(mates)));
    expect(await plays({})).toBe(net("team:champion", s({})));
  });

  it("leave an unknown bot's seat to the server, so the table never stalls", async () => {
    const bots = new HostBots("g1", { 1: { token: "t1", name: "nobody" } });
    GET.mockResolvedValueOnce({ data: state(1, 1, { opener: 1, hand: [0, 1, 2] }) });
    POST.mockResolvedValueOnce({ data: state(1, 2) });
    expect(await bots.play(1)).toBe(2);
    expect(sent(0).body.action).toBeNull();
  });

  it("ask again after a refused move, and when the server doesn't send the next state", async () => {
    const bots = new HostBots("g1", { 1: bot(1), 2: bot(2) });
    GET.mockResolvedValueOnce({ data: state(1, 1) });
    POST.mockResolvedValueOnce({ data: state(1, 1) });
    POST.mockResolvedValueOnce({ error: "not this seat's turn" });
    expect(await bots.play(1)).toBe(1);
    expect(await bots.play(1)).toBeUndefined();
    GET.mockResolvedValueOnce({ data: state(1, 1) });
    POST.mockResolvedValueOnce({ data: state(1, 2, { next: undefined }) });
    expect(await bots.play(1)).toBe(2);
    GET.mockResolvedValueOnce({ data: state(2, 2) });
    POST.mockResolvedValueOnce({ data: state(2, 0) });
    expect(await bots.play(2)).toBe(0);
    expect(GET).toHaveBeenCalledTimes(3);
  });
});

describe("the host's table while its bots play", () => {
  const view = (version: number, to_act: number): GameView =>
    ({
      id: "g1",
      version,
      server_ms: Date.now(),
      me: 0,
      step: 0,
      steps: [],
      base: null,
      signals: [],
      looks: [],
      seats: [],
      actions: [],
      deal_at: null,
      result: null,
      to_act,
    }) as unknown as GameView;

  it("refreshes for a run of bot moves, not for each of them", async () => {
    saveToken("g1", 0, "t0");
    saveHostedBots("g1", { 1: bot(1), 2: bot(2), 3: bot(3) });
    const views: unknown[] = [];
    GET.mockImplementation((path: string) => {
      if (path.endsWith("/bot")) return Promise.resolve({ data: state(1, 1) });
      views.push(path);
      return Promise.resolve({ data: view(9, 0), response: new Response(null, { status: 200 }) });
    });
    // Twelve moves by our bots, then the person's turn.
    for (let i = 0; i < 12; i++) {
      const [seat, next] = [1 + (i % 3), 1 + ((i + 1) % 3)];
      const data = i === 11 ? state(seat, 0) : state(seat, next, { next: state(next, next) });
      POST.mockResolvedValueOnce({ data });
    }
    const game = new TrucoSession("g1", () => {});
    // The person's move is still playing on the table.
    (game as unknown as { queue: { push(b: unknown[]): void } }).queue.push([
      { id: 1, seat: 0, kind: "play", ms: 60_000, think: 0, view: view(1, 1) },
    ]);
    game.show(view(2, 1));
    await vi.waitFor(() => expect(views).toHaveLength(1), { timeout: 5000 });
    expect(POST).toHaveBeenCalledTimes(12);
    expect(game.latest?.to_act).toBe(0);
  });
});
