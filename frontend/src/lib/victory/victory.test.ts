import { cleanup, fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHARACTERS } from "$lib/avatar/avatar";
import type { TableView } from "$lib/table/types";
import { AVATAR, BEATS } from "./build";
import { finaleOf } from "./mvp";
import { back, soft, track } from "./rig";
import { SCENES } from "./scenes";
import { BUILT, MS, poseOf, viewOf } from "./types";
import Victory from "./Victory.svelte";

describe("track", () => {
  it("goes from key to key, and stays at the first and the last", () => {
    const keys = [[1, 10], [2, 20, soft], [3, 0, back]] as const; // prettier-ignore
    const at = [0, 1, 1.5, 2, 3, 9].map((t) => Math.round(track(t, keys)));
    expect(at).toEqual([10, 10, 15, 20, 0, 0]);
  });
});

it("every avatar has its scene", () => {
  expect(SCENES.map((s) => s.character).sort()).toEqual([...CHARACTERS].sort());
});

describe.each(SCENES)("$character", (scene) => {
  it.each([[1920, 1080], [412, 915], [1024, 768], [2560, 1080]])("has every part in a real place at %i×%i", (w, h) => {
    const view = viewOf(w, h);
    for (let t = 0; t <= MS / 1000; t += 0.05) {
      for (const { x = 0, y = 0, turn = 0, scale = 1 } of Object.values(poseOf(scene, t, view))) {
        expect([x, y, turn, scale].flat().every(Number.isFinite)).toBe(true);
      }
    }
  }); // prettier-ignore
  it("keeps one expression, comes into its pose in one smooth movement and holds it", () => {
    const view = viewOf(1280, 720);
    const own = (t: number, parts: RegExp) =>
      Object.entries(poseOf(scene, t, view)).filter(([part]) => parts.test(part));
    expect(own(BUILT, /^(eyes|mouth|brow)/)).toEqual(own(0, /^(eyes|mouth|brow)/));
    const body = /^(head|face)$/;
    expect(own(BEATS[AVATAR], body)).toEqual(own(0, body));
    expect(own(BUILT, body)).not.toEqual(own(0, body));
    expect(own(MS / 1000, body)).toEqual(own(BUILT, body));
    // It only goes up, and never far from one frame to the next.
    let before = poseOf(scene, BEATS[AVATAR], view).character.y!;
    for (let t = BEATS[AVATAR]; t < BUILT; t += 1 / 60) {
      const y = poseOf(scene, t, view).character.y!;
      expect(y).toBeLessThanOrEqual(before);
      expect(before - y).toBeLessThan(22);
      before = y;
    }
  });
});

describe("Victory", () => {
  beforeEach(() => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {}))); // prettier-ignore
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });
  const [scene, other] = SCENES;
  const [word] = scene.words;

  it("writes nothing on the screen", () => {
    const { container } = render(Victory, { scene, word, onDone: vi.fn() });
    expect(container.textContent?.trim()).toBe("");
  });
  it("is skipped with a tap or a key", async () => {
    const onDone = vi.fn();
    render(Victory, { scene, word, onDone });
    await fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(onDone).toHaveBeenCalledTimes(2);
  });
  it("gives way at once without a connection", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("offline")))); // prettier-ignore
    const onDone = vi.fn();
    render(Victory, { scene: other, word, onDone });
    await vi.waitFor(() => expect(onDone).toHaveBeenCalled());
  });
});

describe("the MVP", () => {
  const seat = (n: number, more: object = {}) => ({
    seat: n,
    character: CHARACTERS[n],
    team: n % 2,
    ...more,
  });
  const over = (game: string, more: object, seats = [0, 1, 2, 3].map((n) => seat(n))) =>
    ({ id: "a1b2", game, seats, ...more }) as unknown as TableView;
  const who = (view: TableView) => finaleOf(view)?.character;

  it("in truco is who won the most for the team that won", () => {
    const player_stats = [
      { seat: 0, rondas: 2, envidos: 2 },
      { seat: 1, rondas: 9, envidos: 9 }, // the other team
      { seat: 2, rondas: 5, envidos: 0 },
    ];
    expect(who(over("truco", { result: { winner: 0 }, player_stats }))).toBe(CHARACTERS[0]);
  });
  it("without partners is the winner", () => {
    expect(who(over("ludo", { winner: 3 }))).toBe(CHARACTERS[3]);
    expect(who(over("damas", { winners: [1] }))).toBe(CHARACTERS[1]);
  });
  it("between partners is who closed the last hand, or either", () => {
    const won = { winner: 1, last_hand: { out: 3 } };
    expect(who(over("domino", won))).toBe(CHARACTERS[3]);
    expect([CHARACTERS[1], CHARACTERS[3]]).toContain(who(over("domino", { winner: 1 })));
  });
  it("in chancho is who has the fewest letters, if only one does", () => {
    const letters = (...n: number[]) =>
      over("chancho", { eliminacion: false }, n.map((l, i) => seat(i, { letters: l }))); // prettier-ignore
    expect(who(letters(7, 1, 3))).toBe(CHARACTERS[1]);
    expect(who(letters(7, 1, 1))).toBeUndefined();
  });
  it("is nobody on a tie, in a game given up, or where the game doesn't say", () => {
    expect(who(over("damas", { winners: [] }))).toBeUndefined();
    expect(who(over("generala", { winners: [0, 2] }))).toBeUndefined();
    expect(who(over("ludo", { winner: 0, ended: { reason: "forfeit" } }))).toBeUndefined();
    expect(who(over("unknown", { winner: 0 }))).toBeUndefined();
  });
  it("is the same, with the same word, on every device", () => {
    const view = over("escoba", { winner: 0 });
    expect(finaleOf(view)).toEqual(finaleOf({ ...view, me: 2 }));
  });
});
