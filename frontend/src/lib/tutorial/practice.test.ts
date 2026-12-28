import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateProfile } from "$lib/profile.svelte";
import { LEVELS } from "./levels";
import { practiceSeats, startPractice } from "./practice";

const { goto, createTable } = vi.hoisted(() => ({ goto: vi.fn(), createTable: vi.fn() }));
vi.mock("$app/navigation", () => ({ goto }));
vi.mock("$lib/table/create", () => ({ createTable }));

const duel = { format: "pica_pica", mode: "strict" } as const;

beforeEach(() => {
  goto.mockReset();
  createTable.mockReset().mockResolvedValue({ id: "local.x" });
  updateProfile({ name: "Ana" });
});

describe("a lesson's practice game", () => {
  it("seats the player first, then as many bots as the format takes", () => {
    const seats = practiceSeats(duel, "Ana", "novato");
    expect(seats).toHaveLength(2);
    expect(seats[0]).toMatchObject({ kind: "human", name: "Ana", character: "novato" });
    expect(seats[1]).toMatchObject({ kind: "bot" });
    expect(practiceSeats({ ...duel, format: "redonda" }, "Ana", null)).toHaveLength(6);
  });

  it("seats the level's rival as a bot this browser plays", async () => {
    const [, rival] = practiceSeats({ ...duel, rival: "zorro" }, "Ana", null);
    expect(rival).toMatchObject({ kind: "client_bot", client_bot: "zorro" });
    expect(rival.marker).toBeTruthy();
    const level = LEVELS.find((l) => l.practice.rival)!;
    await startPractice(level);
    expect(createTable.mock.calls[0][0].bots).toEqual({ 1: level.practice.rival });
  });

  it("deals on this device and opens the table, or says why it couldn't", async () => {
    expect(await startPractice(LEVELS[0])).toBeNull();
    expect(createTable.mock.calls[0][0]).toMatchObject({ path: "/api/games", people: ["Ana"] });
    expect(goto).toHaveBeenCalledWith("/play/local.x");
    goto.mockReset();
    createTable.mockResolvedValue({ error: "no engine" });
    expect(await startPractice(LEVELS[0])).toBe("no engine");
    expect(goto).not.toHaveBeenCalled();
  });
});
