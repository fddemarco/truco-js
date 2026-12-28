// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const games = { connected: vi.fn(), connect: vi.fn(), unlock: vi.fn(), show: vi.fn() };
vi.mock("@capacitor/core", () => ({ registerPlugin: () => games }));
vi.mock("./play.json", () => ({
  default: { projectId: "1", ids: { "truco.ganador.madera": "Cgk1" } },
}));
const where = vi.hoisted(() => ({ IN_APP: true, DEVELOPER: false, flags: { achievements: true } }));
vi.mock("$lib/flags", () => where);

async function play(more: Partial<typeof where> = {}) {
  vi.resetModules();
  Object.assign(where, { IN_APP: true, DEVELOPER: false, flags: { achievements: true } }, more);
  return import("./play");
}
beforeEach(() => {
  for (const each of Object.values(games)) each.mockReset().mockResolvedValue(undefined);
  games.connected.mockResolvedValue({ connected: true });
});

it("tells Google Play the levels it knows of", async () => {
  const { sync } = await play();
  expect(await sync(["truco.ganador.madera", "truco.unknown"])).toBe(true);
  expect(games.unlock).toHaveBeenCalledWith({ ids: ["Cgk1"] });
});

it("says nothing for a player who isn't signed in", async () => {
  games.connected.mockResolvedValue({ connected: false });
  const { sync } = await play();
  expect(await sync(["truco.ganador.madera"])).toBe(false);
  expect(games.unlock).not.toHaveBeenCalled();
});

it("never throws when Google Play fails", async () => {
  games.unlock.mockRejectedValue(new Error("offline"));
  games.connect.mockRejectedValue(new Error("offline"));
  games.show.mockRejectedValue(new Error("offline"));
  const { sync, connect, show } = await play();
  expect(await sync(["truco.ganador.madera"])).toBe(false);
  expect(await connect([])).toBe(false);
  await show();
});

it("is only in the app from Google Play, with the achievements on", async () => {
  for (const other of [
    { IN_APP: false },
    { DEVELOPER: true },
    { flags: { achievements: false } },
  ]) {
    const { sync, inPlayGames } = await play(other);
    expect(inPlayGames).toBe(false);
    expect(await sync(["truco.ganador.madera"])).toBe(false);
  }
  expect(games.connected).not.toHaveBeenCalled();
});
