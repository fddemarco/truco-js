import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameAction } from "$lib/api/client";
import {
  droppedOnFelt,
  inSwipeZone,
  keptSlots,
  moreMenu,
  panelSlots,
  SENA_PRESS_MS,
  senaDuration,
  SenaPress,
  swipeDirection,
} from "./controls";

describe("touch gestures", () => {
  it("reads a swipe only when it goes far enough, mostly one way", () => {
    expect(swipeDirection(5, 120)).toBe("down");
    expect(swipeDirection(0, -90)).toBe("up");
    expect(swipeDirection(-100, 10)).toBe("left");
    expect(swipeDirection(100, 10)).toBe("right");
    expect(swipeDirection(10, 30)).toBeNull(); // too short: a tap
    expect(swipeDirection(80, 80)).toBeNull(); // diagonal
  });

  it("plays a dragged card once it leaves the hand far enough up", () => {
    expect(droppedOnFelt(-100, 136)).toBe(true);
    expect(droppedOnFelt(-60, 136)).toBe(false);
    expect(droppedOnFelt(200, 136)).toBe(false);
  });
});

describe("a seña held", () => {
  it("keeps a seña's length within what the server takes", () => {
    expect(senaDuration(20)).toBe(150);
    expect(senaDuration(900)).toBe(900);
    expect(senaDuration(9000)).toBe(5000);
  });
});

const a = (kind: GameAction["kind"], extra: Partial<GameAction> = {}): GameAction => ({
  kind,
  card: null,
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
  ...extra,
});

describe("held input", () => {
  afterEach(() => vi.useRealTimers());

  it("starts a seña after its press and times it from then until let go", () => {
    vi.useFakeTimers();
    const started = vi.fn();
    const press = new SenaPress(started);
    press.press("sena_01");
    vi.advanceTimersByTime(SENA_PRESS_MS - 10);
    // A brush of the key: nothing made.
    expect(press.release()).toBeNull();
    expect(started).not.toHaveBeenCalled();
    press.press("sena_02");
    vi.advanceTimersByTime(SENA_PRESS_MS);
    expect(started).toHaveBeenCalledWith({ sena: "sena_02", spot: "ojo_derecho" });
    vi.advanceTimersByTime(600);
    expect(press.release()).toEqual({ sena: "sena_02", spot: "ojo_derecho", durationMs: 600 });
  });
});

describe("the action panel", () => {
  const kinds = (xs: (GameAction | null)[]) => xs.map((x) => x?.kind ?? null);

  it("puts fold, call and raise in their slots when a truco waits for an answer", () => {
    const slots = panelSlots(
      [a("quiero"), a("no_quiero"), a("retruco"), a("envido"), a("me_voy_al_mazo")],
      null,
    );
    expect(kinds([slots.fold, slots.call, slots.raise])).toEqual([
      "no_quiero",
      "quiero",
      "retruco",
    ]);
    expect(kinds(slots.envido)).toEqual(["envido", null, null]);
    // The fold slot is taken: the mazo waits with the rarer moves.
    expect(kinds(slots.extras)).toEqual(["me_voy_al_mazo"]);
  });

  it("folds to the mazo and raises with truco when nobody is asking", () => {
    const slots = panelSlots(
      [a("truco"), a("envido"), a("real_envido"), a("falta_envido"), a("nos_vamos_al_mazo")],
      null,
    );
    expect(kinds([slots.fold, slots.call, slots.raise])).toEqual([
      "nos_vamos_al_mazo",
      null,
      "truco",
    ]);
    expect(kinds(slots.envido)).toEqual(["envido", "real_envido", "falta_envido"]);
    expect(slots.extras).toEqual([]);
  });

  it("declares the real tanto in the call slot, son buenas in the fold slot", () => {
    const numbers = [20, 27, 33].map((n) => a("declarar", { number: n }));
    const slots = panelSlots([...numbers, a("son_buenas")], 27);
    expect(slots.call).toBe(numbers[1]);
    expect(slots.fold?.kind).toBe("son_buenas");
    expect(slots.numbers.map((x) => x.number)).toEqual([20, 33]);
    // Unknown tanto: no call, every number offered.
    expect(panelSlots(numbers, null).numbers).toHaveLength(3);
  });

  it("offers the truco levels past the next one, to skip the chain (12.3)", () => {
    // Interactive: any higher level may be sung; the next one is the raise.
    const slots = panelSlots([a("truco"), a("retruco"), a("vale_cuatro")], null);
    expect(slots.raise?.kind).toBe("truco");
    expect(kinds(slots.extras)).toEqual(["retruco", "vale_cuatro"]);
  });
});

describe("the interactive mode's Más menu", () => {
  const legal = (rows: ReturnType<typeof moreMenu>) =>
    rows.filter((r) => r.action).map((r) => r.kind);

  it("keeps every row in place, whatever is legal, with the skipped levels on top", () => {
    const quiet = moreMenu([a("truco"), a("mostrar")], true);
    const skipping = moreMenu([a("truco"), a("retruco"), a("vale_cuatro"), a("tapar")], true);
    expect(legal(quiet)).toEqual(["mostrar"]);
    expect(legal(skipping)).toEqual(["retruco", "vale_cuatro", "tapar"]);
    expect(skipping.slice(2).map((r) => r.kind)).toEqual(quiet.map((r) => r.kind));
    // One against one there is no team to leave with.
    expect(moreMenu([], false).map((r) => r.kind)).not.toContain("nos_vamos_al_mazo");
  });

  it("leaves no move out: each is in a slot, a reply or the menu", () => {
    const kinds = [
      ...["envido", "real_envido", "falta_envido", "truco", "retruco", "vale_cuatro"],
      ...["quiero", "no_quiero", "me_voy_al_mazo", "nos_vamos_al_mazo", "pedir_perdon"],
      ...["aceptar_perdon", "objetar", "reclamar", "mostrar", "tapar"],
    ] as GameAction["kind"][];
    const actions = kinds.map((k) => a(k));
    const s = panelSlots(actions, null);
    const shown = [...s.envido, s.fold, s.call, s.raise, ...s.replies].map((x) => x?.kind);
    expect(new Set([...shown, ...legal(moreMenu(actions, true))])).toEqual(new Set(kinds));
    expect(s.replies.map((x) => x.kind)).toEqual(["reclamar", "objetar", "aceptar_perdon"]);
  });
});

describe("card keys", () => {
  const card = (number: number, suit = "espada") => ({ number, suit });

  it("keeps each card on its key after another is played", () => {
    const dealt = [card(1), card(2), card(3)];
    expect(keptSlots([], dealt)).toEqual(dealt);
    // The second played: the first and third keep their places (and keys).
    expect(keptSlots(dealt, [card(1), card(3)])).toEqual(dealt);
    expect(keptSlots(dealt, [card(3)])).toEqual(dealt);
  });

  it("starts again from the hand on a new deal or a changed card", () => {
    const dealt = [card(1), card(2), card(3)];
    expect(keptSlots(dealt, [card(4), card(5), card(6)])).toEqual([card(4), card(5), card(6)]);
    expect(keptSlots(dealt, [card(1), card(7, "oro")])).toEqual([card(1), card(7, "oro")]);
  });
});

describe("swipes", () => {
  it("leaves swipes from the screen's edges to the phone", () => {
    expect(inSwipeZone(200, 400, 400, 800)).toBe(true);
    expect(inSwipeZone(10, 400, 400, 800)).toBe(false);
    expect(inSwipeZone(200, 790, 400, 800)).toBe(false);
    expect(inSwipeZone(200, 20, 400, 800)).toBe(false);
  });
});
