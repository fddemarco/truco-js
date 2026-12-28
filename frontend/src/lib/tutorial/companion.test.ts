import { describe, expect, it, vi } from "vitest";
import type { BotState, GameView } from "$lib/api/client";
import { cardId } from "$lib/bots/sim/cards";
import { Companion, wantsWhisper } from "./companion.svelte";

// Seat 0 is mano with the 1 de espada, 4 de copa and 5 de copa; nothing has happened yet.
const hand = [cardId(1, "espada"), cardId(4, "copa"), cardId(5, "copa")];
const state: BotState = {
  seat: 0,
  version: 3,
  target: 30,
  to_act: 0,
  finished: false,
  mano: 0,
  score: [0, 0],
  hand,
  moves: [],
  points: [0, 0],
  said: [-1, -1],
  legal: [...hand, 40, 41, 42, 43, 48].sort((a, b) => a - b),
  players: 2,
  seen: [],
  duel: [],
  falta: 0,
  flor: false,
  next: null,
};

const actions = [
  ...[
    [1, "espada"],
    [4, "copa"],
    [5, "copa"],
  ].map(([number, suit]) => ({
    kind: "jugar" as const,
    card: { number: number as number, suit: suit as string },
    number: null,
    sena: null,
    power: null,
    target: null,
    suit: null,
  })),
  ...(["envido", "real_envido", "falta_envido", "truco", "me_voy_al_mazo"] as const).map(
    (kind) => ({
      kind,
      card: null,
      number: null,
      sena: null,
      power: null,
      target: null,
      suit: null,
    }),
  ),
];
const view = { version: 3, me: 0, to_act: 0, actions } as unknown as GameView;

describe("Companion", () => {
  it("whispers only on this seat's turn, with moves, once the beats are over", () => {
    expect(wantsWhisper(view, false)).toBe(true);
    expect(wantsWhisper(view, true)).toBe(false);
    expect(wantsWhisper({ ...view, to_act: 1 }, false)).toBe(false);
    expect(wantsWhisper({ ...view, actions: [] }, false)).toBe(false);
    expect(wantsWhisper(null, false)).toBe(false);
  });

  it("asks the source once per view and whispers about the move", async () => {
    const source = vi.fn(async () => state);
    const a = new Companion(source);
    await a.update(view, false);
    expect(a.line?.es).toBeTruthy();
    await a.update(view, false);
    expect(source).toHaveBeenCalledTimes(1);
    // The rival's turn: the line goes.
    await a.update({ ...view, version: 4, to_act: 1 }, false);
    expect(a.line).toBeNull();
  });

  it("says nothing when the source has no state (offline, or no codes)", async () => {
    const a = new Companion(async () => null);
    await a.update(view, false);
    expect(a.line).toBeNull();
  });
});
