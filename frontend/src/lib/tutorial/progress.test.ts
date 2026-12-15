import { beforeEach, describe, expect, it, vi } from "vitest";

describe("tutorial progress", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  it("keeps the best score and suggests the first unfinished level", async () => {
    const { completeLevel, nextLevel, progress } = await import("./progress.svelte");
    expect(nextLevel()?.id).toBe("cartas");
    completeLevel("cartas", 10, 12);
    completeLevel("cartas", 5, 12);
    expect(progress.done.cartas).toEqual({ correct: 10, total: 12 });
    expect(nextLevel()?.id).toBe("envido");
  });

  it("says when a level's prerequisites are done", async () => {
    const { completeLevel, ready } = await import("./progress.svelte");
    const { levelById } = await import("./levels");
    const equilibrio = levelById("equilibrio")!;
    expect(ready(levelById("cartas")!)).toBe(true);
    expect(ready(equilibrio)).toBe(false);
    completeLevel("probabilidad", 1, 1);
    completeLevel("valor", 1, 1);
    expect(ready(equilibrio)).toBe(true);
  });

  it("survives a reload and drops unknown levels", async () => {
    localStorage.setItem(
      "tutorial:progress",
      JSON.stringify({ cartas: { correct: 3, total: 3 }, gone: { correct: 1, total: 1 } }),
    );
    const { progress, stars } = await import("./progress.svelte");
    expect(Object.keys(progress.done)).toEqual(["cartas"]);
    expect(stars(progress.done.cartas)).toBe(3);
    expect(stars({ correct: 7, total: 10 })).toBe(2);
    expect(stars({ correct: 1, total: 10 })).toBe(1);
  });

  it("ignores broken storage", async () => {
    localStorage.setItem("tutorial:progress", "{nope");
    const { progress } = await import("./progress.svelte");
    expect(progress.done).toEqual({});
  });
});
