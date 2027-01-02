// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameAction } from "$lib/api/client";
import {
  droppedOnFelt,
  inSwipeZone,
  keptSlots,
  panelSlots,
  SIGNAL_PRESS_MS,
  signalDuration,
  SignalPress,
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

describe("a signal held", () => {
  it("keeps a signal's length within what the server takes", () => {
    expect(signalDuration(20)).toBe(150);
    expect(signalDuration(900)).toBe(900);
    expect(signalDuration(9000)).toBe(5000);
  });
});

const a = (kind: GameAction["kind"], extra: Partial<GameAction> = {}): GameAction => ({
  kind,
  card: null,
  number: null,
  signal: null,
  ...extra,
});

describe("held input", () => {
  afterEach(() => vi.useRealTimers());

  it("starts a signal after its press and times it from then until let go", () => {
    vi.useFakeTimers();
    const started = vi.fn();
    const press = new SignalPress(started);
    press.press("signal_01");
    vi.advanceTimersByTime(SIGNAL_PRESS_MS - 10);
    // A brush of the key: nothing made.
    expect(press.release()).toBeNull();
    expect(started).not.toHaveBeenCalled();
    press.press("signal_02");
    vi.advanceTimersByTime(SIGNAL_PRESS_MS);
    expect(started).toHaveBeenCalledWith({ signal: "signal_02", spot: "right_eye" });
    vi.advanceTimersByTime(600);
    expect(press.release()).toEqual({ signal: "signal_02", spot: "right_eye", durationMs: 600 });
  });
});

describe("the action panel", () => {
  const kinds = (xs: (GameAction | null)[]) => xs.map((x) => x?.kind ?? null);

  it("puts fold, call and raise in their slots when a truco waits for an answer", () => {
    const slots = panelSlots(
      [a("quiero"), a("no_quiero"), a("retruco"), a("envido"), a("fold")],
      null,
    );
    expect(kinds([slots.fold, slots.call, slots.raise])).toEqual([
      "no_quiero",
      "quiero",
      "retruco",
    ]);
    expect(kinds(slots.envido)).toEqual(["envido", null, null]);
    // The fold slot is taken: folding waits with the rarer moves.
    expect(kinds(slots.extras)).toEqual(["fold"]);
  });

  it("folds and raises with truco when nobody is asking", () => {
    const slots = panelSlots(
      [a("truco"), a("envido"), a("real_envido"), a("falta_envido"), a("team_fold")],
      null,
    );
    expect(kinds([slots.fold, slots.call, slots.raise])).toEqual(["team_fold", null, "truco"]);
    expect(kinds(slots.envido)).toEqual(["envido", "real_envido", "falta_envido"]);
    expect(slots.extras).toEqual([]);
  });

  it("declares the real tally in the call slot, son buenas in the fold slot", () => {
    const numbers = [20, 27, 33].map((n) => a("declare", { number: n }));
    const slots = panelSlots([...numbers, a("son_buenas")], 27);
    expect(slots.call).toBe(numbers[1]);
    expect(slots.fold?.kind).toBe("son_buenas");
    expect(slots.numbers.map((x) => x.number)).toEqual([20, 33]);
    // Unknown tally: no call, every number offered.
    expect(panelSlots(numbers, null).numbers).toHaveLength(3);
  });

  it("offers the truco levels past the next one, to skip the chain (12.3)", () => {
    // Interactive: any higher level may be sung; the next one is the raise.
    const slots = panelSlots([a("truco"), a("retruco"), a("vale_cuatro")], null);
    expect(slots.raise?.kind).toBe("truco");
    expect(kinds(slots.extras)).toEqual(["retruco", "vale_cuatro"]);
  });

  it("keeps Claim and Challenge out of the extras: their time passes", () => {
    const slots = panelSlots([a("cover"), a("challenge"), a("show"), a("claim")], null);
    expect(kinds(slots.replies)).toEqual(["claim", "challenge"]);
    expect(kinds(slots.extras)).toEqual(["show", "cover"]);
  });
});

describe("card keys", () => {
  const card = (number: number, suit = "sword") => ({ number, suit });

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
    expect(keptSlots(dealt, [card(1), card(7, "coin")])).toEqual([card(1), card(7, "coin")]);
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
