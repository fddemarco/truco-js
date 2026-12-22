import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameEvent, GameView, StepView } from "$lib/api/client";
import {
  ACT_MS,
  BANNER_MS,
  DEFAULT_TIMING,
  ENVIDO_STAGGER_MS,
  HUMAN_MS,
  speedOf,
  stepBeats,
  timingLabel,
  type Beat,
} from "./animation";

const ev = (kind: string, extra: Partial<GameEvent> = {}): GameEvent => ({
  seat: 1,
  kind,
  card: null,
  cards: null,
  number: null,
  points: null,
  upheld: null,
  stakes: null,
  tantos: null,
  source: null,
  hand_kind: null,
  power: null,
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
        envido: { tantos: { 0: 25, 1: 28, 3: null } },
      }) as unknown as GameView;
    const resolved = (mode: string) =>
      stepBeats([{ index, seat: null, events: [ev("envido_resuelto")], view: view(mode) }])[0];
    expect(resolved("strict").ms).toBe(BANNER_MS + 3 * ENVIDO_STAGGER_MS);
    // interactive: each number was its own beat already
    expect(resolved("interactive").ms).toBe(BANNER_MS);
  });

  it("makes a beat per card or canto and skips bookkeeping", () => {
    const out = beats([
      ev("jugar", { card: { number: 1, suit: "espada" } }),
      ev("declarar", { number: 27 }),
      ev("sena"),
      ev("interferencia"),
    ]);
    expect(out.map((b) => b.kind)).toEqual(["jugar", "declarar"]);
    expect(out[1].number).toBe(27);
    expect(out[0].id).not.toBe(out[1].id);
  });

  it("shows each move on the table the server sent with it", () => {
    const deal = step([ev("reparto", { seat: null })], 10);
    const quiet = step([ev("sena", { seat: 2 })], 11); // nothing to animate
    const card = step([ev("jugar", { seat: 4 }), ev("ronda", { seat: 4, number: 1 })], 12);
    const out = stepBeats([deal, quiet, card]);
    expect(out.map((b) => [b.kind, b.view.version])).toEqual([
      ["reparto", 10], // the new mano, hands and all, from the deal on
      ["jugar", 12], // a card and the ronda it closes share their table
      ["ronda", 12],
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
      expect(b.ms - b.think).toBe(ACT_MS);
    }
    expect(new Set(many.map((b) => b.ms)).size).toBeGreaterThan(1); // not robotic
    const [human, ronda] = beats([ev("quiero", { seat: 0 }), ev("ronda", { seat: 3 })], bots);
    expect(human).toMatchObject({ ms: ACT_MS, think: 0 }); // a canto: its own time
    const [card] = beats([ev("jugar", { seat: 0 })], bots);
    expect(card).toMatchObject({ ms: HUMAN_MS, think: 0 });
    expect(ronda).toMatchObject({ ms: BANNER_MS, think: 0 });
  });

  it("scales every beat by the animations' speed, but a canto lasts its own time", () => {
    const events = [
      ev("jugar", { seat: 1 }),
      ev("truco", { seat: 1 }),
      ev("quiero", { seat: 0 }),
      ev("ronda", { seat: 1 }),
      ev("reparto"),
    ];
    const bots = new Set([1]);
    const normal = { animations: 1, cantoMs: 900, senaMs: 100 };
    const [, , , ronda, deal] = stepBeats([step(events)], bots, normal);
    for (const animations of [2, 5]) {
      const pace = 1 / animations;
      const timing = { ...normal, animations };
      const [card, truco, quiero, quickRonda, quickDeal] = stepBeats([step(events)], bots, timing);
      expect(quickRonda.ms).toBe(Math.round(ronda.ms * pace));
      expect(quickDeal.ms).toBe(Math.round(deal.ms * pace));
      // a bot still thinks before it acts, for 1-2 s times the pace
      expect(card.think).toBeGreaterThan(0);
      expect(card.ms).toBeGreaterThanOrEqual(Math.floor(1000 * pace));
      expect(card.ms).toBeLessThanOrEqual(Math.ceil(2000 * pace));
      // the bot thinks at the animations' pace, then its canto stays up the canto time
      expect(truco.ms).toBe(truco.think + 900);
      expect(truco.think).toBeLessThanOrEqual(Math.ceil(1350 * pace));
      expect(quiero).toMatchObject({ ms: 900, think: 0 });
    }
  });

  it("defaults to the old fast pace, with cantos 0.2 s longer than they were there", () => {
    const [quiero] = stepBeats([step([ev("quiero", { seat: 0 })])], new Set(), DEFAULT_TIMING);
    expect(quiero.ms).toBe(HUMAN_MS * 0.5 + 200);
    expect(speedOf(DEFAULT_TIMING)).toBe("fast");
    expect(speedOf({ ...DEFAULT_TIMING, animations: 1 })).toBe("normal");
    expect(speedOf({ ...DEFAULT_TIMING, animations: 5 })).toBe("instant");
  });

  it("labels each slider's value", () => {
    expect(timingLabel("animations", 2.5, "es")).toBe("2,5×");
    expect(timingLabel("cantoMs", 550, "en")).toBe("0.55 s");
  });
});
