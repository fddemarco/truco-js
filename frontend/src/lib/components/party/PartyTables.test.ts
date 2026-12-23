/**
 * Every Modo Fiesta modifier at work, drawn by the real table: views recorded from the Python
 * engine's games (`make party-views`, experiments/party_views.py), one modifier in the deck
 * each, plus a game with two. A view the table can't draw, or draws missing cards, fails here.
 */
import { render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView } from "$lib/api/client";
import GameTable from "../GameTable.svelte";
import recorded from "./views.json";

interface Recorded {
  modifier: string;
  format: string;
  mode: string;
  view: GameView;
}

const cases = (recorded as unknown as Recorded[]).map((r, i) => ({
  ...r,
  name: `${r.modifier} (${r.format}, ${r.mode}) #${i}`,
}));

beforeEach(() => {
  // jsdom plays no sound: the table's sounds would log "not implemented".
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);
});
afterEach(() => vi.restoreAllMocks());

describe("the table in Modo Fiesta, with views from the engine", () => {
  it("has every modifier and a game with two", () => {
    const mods = new Set(cases.map((c) => c.modifier));
    expect(mods.size).toBeGreaterThanOrEqual(31);
    expect(mods.has("robo+rebobinar")).toBe(true);
  });

  it.each(cases)("draws $name", ({ view }) => {
    const errors = vi.spyOn(console, "error");
    const v = { ...view, server_ms: Date.now() };
    render(GameTable, { view: v, viewer: v.me ?? 0, onAct: vi.fn(), onSena: vi.fn() });
    expect(errors).not.toHaveBeenCalled();
    const hud = screen.getAllByTestId("party-hud")[0];
    const now = v.party!.in_play;
    expect(within(hud).queryAllByTestId("party-now")).toHaveLength(now ? 1 : 0);
    const past = within(hud).queryAllByTestId("party-past");
    expect(past).toHaveLength(v.party!.revealed.length - (now ? 1 : 0));
    for (const s of v.seats) {
      const stack = screen.queryAllByTestId(`stack-${s.seat}`)[0];
      if (stack) expect(stack.querySelectorAll(".played")).toHaveLength(s.played.length);
    }
  });
});
