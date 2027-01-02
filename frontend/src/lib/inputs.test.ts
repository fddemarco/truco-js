// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { GameAction, GameView } from "$lib/api/client";
import { actionForHeard, cameraWanted, signalMove, voiceLegal } from "./inputs";

const action = (kind: GameAction["kind"], extra: Partial<GameAction> = {}): GameAction => ({
  kind,
  card: null,
  number: null,
  signal: null,
  ...extra,
});

const view = (over: Partial<GameView> = {}) =>
  ({ me: 0, to_act: 0, result: null, seats: [{}, {}, {}, {}], ...over }) as unknown as GameView;

describe("voice at the table", () => {
  it("listens only for the calls legal now, with the tallies that may be declared", () => {
    expect(
      voiceLegal([action("play", { card: { number: 1, suit: "coin" } }), action("truco")]),
    ).toEqual({ kinds: ["truco"] });
    expect(
      voiceLegal([
        action("declare", { number: 27 }),
        action("declare", { number: 5 }),
        action("son_buenas"),
      ]),
    ).toEqual({ kinds: ["declare", "son_buenas"], numbers: [27, 5] });
    expect(voiceLegal([action("play"), action("signal", { signal: "signal_01" })])).toBeNull();
  });

  it("turns what was heard into the legal move, with its number when declaring", () => {
    const actions = [action("declare", { number: 27 }), action("son_buenas")];
    expect(
      actionForHeard({ kind: "declare", number: 27, phrase: "veintisiete", score: 1 }, actions),
    ).toEqual(actions[0]);
    expect(
      actionForHeard({ kind: "declare", number: 30, phrase: "treinta", score: 1 }, actions),
    ).toBeNull();
    expect(actionForHeard({ kind: "truco", phrase: "truco", score: 1 }, actions)).toBeNull();
  });
});

describe("camera at the table", () => {
  it("never reads unless switched on at this table, in a game with signals, before the end", () => {
    expect(cameraWanted(view(), false)).toBe(false);
    expect(cameraWanted(view({ seats: [{}, {}] as GameView["seats"] }), true)).toBe(false);
    expect(cameraWanted(view({ me: null }), true)).toBe(false);
    expect(cameraWanted(view({ result: {} as GameView["result"] }), true)).toBe(false);
  });

  it("reads on the player's turn only, or the whole game", () => {
    expect(cameraWanted(view({ to_act: 0 }), true)).toBe(true);
    expect(cameraWanted(view({ to_act: 1 }), true)).toBe(false);
    expect(cameraWanted(view({ to_act: 1, mode: "interactive" }), true)).toBe(true);
  });

  it("plays a signal as the turn's move in strict mode, as a timed signal in interactive", () => {
    const signal = action("signal", { signal: "signal_06" });
    expect(signalMove("signal_06", 800, [action("play"), signal], false)).toEqual({
      kind: "act",
      action: signal,
    });
    expect(signalMove("signal_01", 800, [signal], false)).toBeNull();
    expect(signalMove("signal_01", 800, [], true)).toEqual({
      kind: "timed",
      signal: "signal_01",
      spot: "eyebrows",
      durationMs: 800,
    });
  });
});
