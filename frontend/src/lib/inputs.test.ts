import { describe, expect, it } from "vitest";
import type { GameAction, GameView } from "$lib/api/client";
import { actionForHeard, cameraWanted, senaMove, voiceLegal } from "./inputs";

const action = (kind: GameAction["kind"], extra: Partial<GameAction> = {}): GameAction => ({
  kind,
  card: null,
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
  ...extra,
});

const view = (over: Partial<GameView> = {}) =>
  ({ me: 0, to_act: 0, result: null, seats: [{}, {}, {}, {}], ...over }) as unknown as GameView;

describe("voice at the table", () => {
  it("listens only for the cantos legal now, with the tantos that may be declared", () => {
    expect(
      voiceLegal([action("jugar", { card: { number: 1, suit: "oro" } }), action("truco")]),
    ).toEqual({ kinds: ["truco"] });
    expect(
      voiceLegal([
        action("declarar", { number: 27 }),
        action("declarar", { number: 5 }),
        action("son_buenas"),
      ]),
    ).toEqual({ kinds: ["declarar", "son_buenas"], numbers: [27, 5] });
    expect(voiceLegal([action("jugar"), action("sena", { sena: "sena_01" })])).toBeNull();
  });

  it("turns what was heard into the legal move, with its number when declaring", () => {
    const actions = [action("declarar", { number: 27 }), action("son_buenas")];
    expect(
      actionForHeard({ kind: "declarar", number: 27, phrase: "veintisiete", score: 1 }, actions),
    ).toEqual(actions[0]);
    expect(
      actionForHeard({ kind: "declarar", number: 30, phrase: "treinta", score: 1 }, actions),
    ).toBeNull();
    expect(actionForHeard({ kind: "truco", phrase: "truco", score: 1 }, actions)).toBeNull();
  });
});

describe("camera at the table", () => {
  it("never reads unless switched on at this table, in a game with señas, before the end", () => {
    expect(cameraWanted(view(), false, "game")).toBe(false);
    expect(cameraWanted(view({ seats: [{}, {}] as GameView["seats"] }), true, "game")).toBe(false);
    expect(cameraWanted(view({ me: null }), true, "game")).toBe(false);
    expect(cameraWanted(view({ result: {} as GameView["result"] }), true, "game")).toBe(false);
  });

  it("reads on the player's turn only, or the whole game", () => {
    expect(cameraWanted(view({ to_act: 0 }), true, "turn")).toBe(true);
    expect(cameraWanted(view({ to_act: 1 }), true, "turn")).toBe(false);
    expect(cameraWanted(view({ to_act: 1 }), true, "game")).toBe(true);
  });

  it("plays a seña as the turn's move in strict mode, as a timed seña in interactive", () => {
    const sena = action("sena", { sena: "sena_06" });
    expect(senaMove("sena_06", 800, [action("jugar"), sena], false)).toEqual({
      kind: "act",
      action: sena,
    });
    expect(senaMove("sena_01", 800, [sena], false)).toBeNull();
    expect(senaMove("sena_01", 800, [], true)).toEqual({
      kind: "timed",
      sena: "sena_01",
      spot: "cejas",
      durationMs: 800,
    });
  });
});
