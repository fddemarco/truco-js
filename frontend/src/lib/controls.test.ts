import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameAction } from "$lib/api/client";
import { SENAS } from "$lib/avatar/avatar";
import {
  droppedOnFelt,
  Hold,
  HOLD_MS,
  holdMs,
  inSwipeZone,
  panelSlots,
  sameAction,
  SENA_PRESS_MS,
  SENA_WHEEL,
  senaAt,
  senaDuration,
  SenaPress,
  slicePosition,
  swipeDirection,
  wheelSlice,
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

describe("the seña wheel", () => {
  it("holds every seña once", () => {
    expect([...SENA_WHEEL].sort()).toEqual([...SENAS].sort());
  });

  it("picks the slice under the pointer, clockwise from the top, none in the centre", () => {
    expect(wheelSlice(0, -80, 8)).toBe(0);
    expect(wheelSlice(80, 0, 8)).toBe(2);
    expect(wheelSlice(0, 80, 8)).toBe(4);
    expect(wheelSlice(-80, 0, 8)).toBe(6);
    expect(wheelSlice(60, -60, 8)).toBe(1);
    expect(wheelSlice(5, 5, 8)).toBeNull();
    // Brows on top, the signaller's right eye on the viewer's left (C.1).
    expect(senaAt(0, -90)).toEqual({ sena: "sena_01", spot: "cejas" });
    expect(senaAt(-60, -60)?.spot).toBe("ojo_derecho");
  });

  it("lays slices out where the pointer finds them", () => {
    for (let i = 0; i < 8; i++) {
      const p = slicePosition(i, 8, 90);
      expect(wheelSlice(p.x, p.y, 8)).toBe(i);
    }
  });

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

describe("hold to confirm", () => {
  afterEach(() => vi.useRealTimers());

  it("makes the move once held long enough, never if let go early", () => {
    vi.useFakeTimers();
    const fire = vi.fn();
    const hold = new Hold<string>(fire);
    hold.start("truco", HOLD_MS);
    vi.advanceTimersByTime(HOLD_MS - 1);
    expect(hold.cancel()).toBe(true);
    vi.advanceTimersByTime(HOLD_MS);
    expect(fire).not.toHaveBeenCalled();
    hold.start("truco", HOLD_MS);
    vi.advanceTimersByTime(HOLD_MS);
    expect(fire).toHaveBeenCalledWith("truco");
    expect(hold.cancel()).toBe(false);
  });

  it("makes it at once with one-touch confirmation", () => {
    const fire = vi.fn();
    new Hold<string>(fire).start("quiero", holdMs("tap"));
    expect(fire).toHaveBeenCalledWith("quiero");
    expect(holdMs("hold")).toBe(HOLD_MS);
  });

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

  it("tells moves apart by card, number and seña", () => {
    const one = a("jugar", { card: { number: 1, suit: "espada" } });
    expect(sameAction(one, a("jugar", { card: { number: 1, suit: "espada" } }))).toBe(true);
    expect(sameAction(one, a("jugar", { card: { number: 4, suit: "oro" } }))).toBe(false);
    expect(sameAction(a("declarar", { number: 27 }), a("declarar", { number: 28 }))).toBe(false);
    expect(sameAction(a("truco"), a("truco"))).toBe(true);
    expect(sameAction(a("truco"), null)).toBe(false);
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
});

describe("swipes", () => {
  it("leaves swipes from the screen's edges to the phone", () => {
    expect(inSwipeZone(200, 400, 400, 800)).toBe(true);
    expect(inSwipeZone(10, 400, 400, 800)).toBe(false);
    expect(inSwipeZone(200, 790, 400, 800)).toBe(false);
    expect(inSwipeZone(200, 20, 400, 800)).toBe(false);
  });
});
