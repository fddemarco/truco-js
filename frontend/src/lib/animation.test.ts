// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameEvent, GameView, StepView } from "$lib/api/client";
import { DEFAULT_TIMING, speedOf, stepBeats, timingLabel, type Beat } from "./animation";
import TIMES from "./truco/times";

const ev = (kind: string, extra: Partial<GameEvent> = {}): GameEvent => ({
  seat: 1,
  kind,
  card: null,
  cards: null,
  number: null,
  points: null,
  upheld: null,
  stakes: null,
  tallies: null,
  source: null,
  hand_kind: null,
  target: null,
  team: null,
  words: null,
  ...extra,
});

/** A step: the events of one move and the table right after it (only `version` tells them apart). */
let index = 0;
function step(events: GameEvent[], version = ++index): StepView {
  return { index, seat: events[0]?.seat ?? null, events, view: { version } as GameView };
}
const beats = (events: GameEvent[], bots?: Set<number>) => stepBeats([step(events)], bots);

describe("stepBeats", () => {
  it("gives a strict envido result time to say every number, one after another", () => {
    const view = (mode: string) =>
      ({
        version: ++index,
        mode,
        envido: { tallies: { 0: 25, 1: 28, 3: null } },
      }) as unknown as GameView;
    const resolved = (mode: string) =>
      stepBeats([{ index, seat: null, events: [ev("envido_resolved")], view: view(mode) }])[0];
    expect(resolved("strict").ms).toBe(TIMES.round.ms + 3 * TIMES.numbers.ms);
    // interactive: each number was its own beat already
    expect(resolved("interactive").ms).toBe(TIMES.round.ms);
  });

  it("makes a beat per card or call and skips bookkeeping", () => {
    const out = beats([
      ev("play", { card: { number: 1, suit: "sword" } }),
      ev("declare", { number: 27 }),
      ev("signal"),
      ev("interference"),
    ]);
    expect(out.map((b) => b.kind)).toEqual(["play", "declare"]);
    expect(out[1].number).toBe(27);
    expect(out[0].id).not.toBe(out[1].id);
  });

  it("shows each move on the table the server sent with it", () => {
    const deal = step([ev("deal", { seat: null })], 10);
    const quiet = step([ev("signal", { seat: 2 })], 11); // nothing to animate
    const card = step([ev("play", { seat: 4 }), ev("round", { seat: 4, number: 1 })], 12);
    const out = stepBeats([deal, quiet, card]);
    expect(out.map((b) => [b.kind, b.view.version])).toEqual([
      ["deal", 10], // the new hand, hands and all, from the deal on
      ["play", 12], // a card and the round it closes share their table
      ["round", 12],
    ]);
  });

  it("gives bots 1-2 s per move, thinking first; humans and announcements their own pace", () => {
    const bots = new Set([1, 2]);
    const many = beats(
      Array.from({ length: 20 }, (_, i) => ev("truco", { seat: 1 + (i % 2) })),
      bots,
    );
    for (const b of many) {
      expect(b.ms).toBeGreaterThanOrEqual(1000);
      expect(b.ms).toBeLessThanOrEqual(2000);
      expect(b.ms - b.think).toBe(650);
    }
    expect(new Set(many.map((b) => b.ms)).size).toBeGreaterThan(1); // not robotic
    const [human, round] = beats([ev("quiero", { seat: 0 }), ev("round", { seat: 3 })], bots);
    expect(human).toMatchObject({ ms: 650, think: 0 }); // a call: its own time
    const [card] = beats([ev("play", { seat: 0 })], bots);
    expect(card).toMatchObject({ ms: TIMES.card.ms, think: 0 });
    expect(round).toMatchObject({ ms: TIMES.round.ms, think: 0 });
  });

  it("scales every beat by the animations' speed, but a call lasts its own time", () => {
    const events = [
      ev("play", { seat: 1 }),
      ev("truco", { seat: 1 }),
      ev("quiero", { seat: 0 }),
      ev("round", { seat: 1 }),
      ev("deal"),
    ];
    const bots = new Set([1]);
    const normal = { animations: 1, callMs: 1100, signalMs: 100 };
    const [, , , round, deal] = stepBeats([step(events)], bots, normal);
    for (const animations of [2, 5]) {
      const pace = 1 / animations;
      const timing = { ...normal, animations };
      const [card, truco, quiero, quickRound, quickDeal] = stepBeats([step(events)], bots, timing);
      expect(quickRound.ms).toBe(Math.round(round.ms * pace));
      expect(quickDeal.ms).toBe(Math.round(deal.ms * pace));
      // a bot still thinks before it acts, for 1-2 s times the pace
      expect(card.think).toBeGreaterThan(0);
      expect(card.ms).toBeGreaterThanOrEqual(Math.floor(1000 * pace));
      expect(card.ms).toBeLessThanOrEqual(Math.ceil(2000 * pace));
      // the bot thinks at the animations' pace, then its call stays up the call time
      expect(truco.ms).toBe(truco.think + 1100);
      expect(truco.think).toBeLessThanOrEqual(Math.ceil(1350 * pace));
      expect(quiero).toMatchObject({ ms: 1100, think: 0 });
    }
  });

  it("defaults to the old fast pace, with calls 0.2 s longer than they were there", () => {
    const [quiero] = stepBeats([step([ev("quiero", { seat: 0 })])], new Set(), DEFAULT_TIMING);
    expect(quiero.ms).toBe(550);
    expect(speedOf(DEFAULT_TIMING)).toBe("fast");
    expect(speedOf({ ...DEFAULT_TIMING, animations: 1 })).toBe("normal");
    expect(speedOf({ ...DEFAULT_TIMING, animations: 5 })).toBe("instant");
  });

  it("labels each slider's value", () => {
    expect(timingLabel("animations", 2.5, "es")).toBe("2,5×");
    expect(timingLabel("callMs", 550, "en")).toBe("1×");
  });
});
