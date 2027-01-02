import { beforeEach, describe, expect, it, vi } from "vitest";

describe("tutorial progress", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("keeps the best score and suggests the first unfinished level", async () => {
    const { completeLevel, nextLevel, progress } = await import("./progress.svelte");
    expect(nextLevel()?.id).toBe("cards");
    completeLevel("cards", 10, 12);
    completeLevel("cards", 5, 12);
    expect(progress.done.cards).toEqual({ correct: 10, total: 12 });
    expect(nextLevel()?.id).toBe("rounds");
  });

  it("survives a reload and drops unknown levels", async () => {
    localStorage.setItem(
      "tutorial:progress",
      JSON.stringify({ cards: { correct: 3, total: 3 }, gone: { correct: 1, total: 1 } }),
    );
    const { progress, stars } = await import("./progress.svelte");
    expect(Object.keys(progress.done)).toEqual(["cards"]);
    expect(stars(progress.done.cards)).toBe(3);
    expect(stars({ correct: 7, total: 10 })).toBe(2);
    expect(stars({ correct: 1, total: 10 })).toBe(1);
  });

  it("ignores broken storage", async () => {
    localStorage.setItem("tutorial:progress", "{nope");
    const { progress } = await import("./progress.svelte");
    expect(progress.done).toEqual({});
  });
});
