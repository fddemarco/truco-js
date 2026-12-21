import { afterEach, describe, expect, it, vi } from "vitest";
import type { BotState, GameView } from "$lib/api/client";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("$lib/api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
  errorMessage: () => "Request failed",
}));
vi.mock("$lib/audio.svelte", () => ({ play: vi.fn(), sfxFor: () => null }));

const { HostBots } = await import("./host");
const { TrucoSession } = await import("$lib/gameSession.svelte");
const { saveHostedBots, saveToken } = await import("$lib/table/storage");

/** A state no sim deal replays (no mano), so the bot plays its first legal card. */
const state = (seat: number, to_act: number | null, over: Partial<BotState> = {}) =>
  ({
    seat,
    version: 1,
    target: 30,
    to_act,
    finished: false,
    mano: null,
    score: [0, 0],
    hand: [],
    moves: [],
    points: [0, 0],
    said: [-1, -1],
    legal: to_act === seat ? [seat] : [],
    players: 4,
    seen: [],
    next: null,
    ...over,
  }) as BotState;

const bot = (seat: number) => ({ token: `t${seat}`, name: "rl-faltero-clutch" });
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
      senas: [],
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
      { id: 1, seat: 0, kind: "jugar", ms: 60_000, think: 0, view: view(1, 1) },
    ]);
    game.show(view(2, 1));
    await vi.waitFor(() => expect(views).toHaveLength(1), { timeout: 5000 });
    expect(POST).toHaveBeenCalledTimes(12);
    expect(game.latest?.to_act).toBe(0);
  });
});
