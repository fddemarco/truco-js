import { beforeEach, describe, expect, it, vi } from "vitest";

const GET = vi.fn();
const POST = vi.fn();
vi.mock("$lib/api/client", () => ({
  api: { GET: (...a: unknown[]) => GET(...a), POST: (...a: unknown[]) => POST(...a) },
}));
vi.mock("$lib/bots/roster", () => ({ CHAMPION: { key: "champ" } }));

const { isChampionWin, keepChampionWin } = await import("./training");
const { loadKept, saveAssisted, saveHostedBots, saveKept } = await import("./table/storage");

const record = {
  game_id: "g1",
  seat: 0,
  player: "Ana",
  bot: "champ",
  target: 30,
  score: [30, 12],
  winner: 0,
  manos: [
    {
      dealer: 1,
      cards: [
        [1, 2, 3],
        [4, 5, 6],
      ],
      steps: [],
    },
  ],
};

beforeEach(() => {
  localStorage.clear();
  GET.mockReset();
  POST.mockReset();
});

describe("isChampionWin", () => {
  it("is a win over the hosted champion, one against one", async () => {
    saveHostedBots("g1", { 1: { token: "t", name: "champ" } });
    expect(await isChampionWin("g1", 0, 0)).toBe(true);
  });

  it("isn't a loss, another bot, a hinted game, a team game or one already kept", async () => {
    saveHostedBots("g1", { 1: { token: "t", name: "champ" } });
    expect(await isChampionWin("g1", 0, 1)).toBe(false);
    expect(await isChampionWin("g1", null, 0)).toBe(false);
    expect(await isChampionWin("g1", 0, null)).toBe(false);

    saveHostedBots("g2", { 1: { token: "t", name: "sheriff" } });
    expect(await isChampionWin("g2", 0, 0)).toBe(false);

    saveHostedBots("g3", { 1: { token: "t", name: "champ" } });
    saveAssisted("g3", "coach");
    expect(await isChampionWin("g3", 0, 0)).toBe(false);

    saveHostedBots("g4", { 1: { token: "t", name: "champ" }, 3: { token: "u", name: "champ" } });
    expect(await isChampionWin("g4", 0, 0)).toBe(false);

    saveHostedBots("g5", { 1: { token: "t", name: "champ" } });
    saveKept("g5");
    expect(await isChampionWin("g5", 0, 0)).toBe(false);

    expect(await isChampionWin("g6", 0, 0)).toBe(false); // no bot hosted here
  });
});

describe("keepChampionWin", () => {
  it("sends the record once the server gives it, and remembers it", async () => {
    GET.mockResolvedValue({ data: record, response: { status: 200 } });
    POST.mockResolvedValue({ data: { id: 1 }, response: { status: 200 } });
    expect(await keepChampionWin("g1", 0, "tok")).toBe(true);
    expect(GET).toHaveBeenCalledWith("/api/games/{game_id}/record", {
      params: { path: { game_id: "g1" }, header: { "X-Seat-Token": "tok" } },
    });
    expect(POST).toHaveBeenCalledWith("/api/training/wins", { body: record });
    expect(loadKept("g1")).toBe(true);
  });

  it("sends nothing when the record isn't a win over the champion", async () => {
    GET.mockResolvedValue({ data: { ...record, bot: "sheriff" }, response: { status: 200 } });
    expect(await keepChampionWin("g1", 0, "tok")).toBe(false);
    GET.mockResolvedValue({ data: { ...record, winner: 1 }, response: { status: 200 } });
    expect(await keepChampionWin("g1", 0, "tok")).toBe(false);
    GET.mockResolvedValue({ error: { detail: "no" }, response: { status: 403 } });
    expect(await keepChampionWin("g1", 0, "tok")).toBe(false);
    expect(POST).not.toHaveBeenCalled();
    expect(loadKept("g1")).toBe(false);
  });

  it("drops the win quietly with no network or a refusal", async () => {
    GET.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(keepChampionWin("g1", 0, "tok")).resolves.toBe(false);

    GET.mockResolvedValue({ data: record, response: { status: 200 } });
    POST.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(keepChampionWin("g1", 0, "tok")).resolves.toBe(false);

    POST.mockResolvedValue({ error: { detail: "doesn't replay" }, response: { status: 422 } });
    await expect(keepChampionWin("g1", 0, "tok")).resolves.toBe(false);
    expect(loadKept("g1")).toBe(false);
  });
});
