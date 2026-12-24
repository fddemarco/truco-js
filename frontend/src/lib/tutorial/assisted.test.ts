import { describe, expect, it, vi } from "vitest";
import type { BotState, GameView } from "$lib/api/client";
import { cardId } from "$lib/bots/sim/cards";
import { Assistant, wantsHint } from "./assisted.svelte";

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

describe("Assistant", () => {
  it("wants a hint only on this seat's turn, with moves, once the beats are over", () => {
    expect(wantsHint(view, false)).toBe(true);
    expect(wantsHint(view, true)).toBe(false);
    expect(wantsHint({ ...view, to_act: 1 }, false)).toBe(false);
    expect(wantsHint({ ...view, actions: [] }, false)).toBe(false);
    expect(wantsHint(null, false)).toBe(false);
  });

  it("asks the source once per view and suggests one of the table's moves", async () => {
    const source = vi.fn(async () => state);
    const a = new Assistant(source);
    await a.update(view, false);
    expect(a.hint).not.toBeNull();
    expect(actions).toContain(a.hint!.action);
    await a.update(view, false);
    expect(source).toHaveBeenCalledTimes(1);
    // The rival's turn: the hint goes.
    await a.update({ ...view, version: 4, to_act: 1 }, false);
    expect(a.hint).toBeNull();
  });

  it("suggests nothing when the source has no state (offline, or no codes)", async () => {
    const a = new Assistant(async () => null);
    await a.update(view, false);
    expect(a.hint).toBeNull();
  });
});
