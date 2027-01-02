import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveLocalGame } from "$lib/local/localTable";
import { wayBack } from "./left";
import { savePlaying } from "./storage";

const play = (id: string, game: string, at: number) => {
  vi.setSystemTime(at);
  saveLocalGame(id, "x", at);
  savePlaying(id, game);
};

describe("the way back to a game left halfway", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date"] });
    return () => vi.useRealTimers();
  });

  it("is to the last one of that game, while it is kept", () => {
    expect(wayBack("truco")).toBeNull();
    play("local.a", "truco", 1000);
    play("local.b", "truco", 2000);
    play("local.c", "escoba", 3000);
    expect(wayBack("truco")).toBe("/play/local.b");
    localStorage.removeItem("localgame:local.b"); // no longer kept on this device
    expect(wayBack("truco")).toBeNull();
    expect(wayBack("escoba")).toBe("/play/local.c");
  });

  it("is gone once that one is over, even if another was left before it", () => {
    play("local.a", "truco", 1000);
    play("local.b", "truco", 2000);
    savePlaying("local.b", null);
    expect(wayBack("truco")).toBeNull();
  });
});
