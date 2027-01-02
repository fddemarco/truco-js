// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { GameView, SignalSeenView } from "$lib/api/client";
import { SIGNALS } from "$lib/avatar/avatar";
import {
  BOT_SIGNAL_GAP_MS,
  BOT_SIGNAL_MS,
  signalShows,
  signalStale,
  WaitingSignals,
} from "./waiting";

const signal = (seat: number, code: string): SignalSeenView =>
  ({ seat, signal: code, round: 0 }) as SignalSeenView;

const table = (over: Partial<GameView> = {}): GameView =>
  ({
    me: 0,
    hand_number: 1,
    duel: null,
    signals_seen: [signal(2, "signal_01")],
    rounds: [[]],
    results: [],
    envido: null,
    ended: null,
    ...over,
  }) as unknown as GameView;

const played = (seat: number, number: number, suit: string) =>
  [[{ seat, card: { number, suit } }]] as unknown as GameView["rounds"];

const at = (seat: number) => (s: number) => s === seat;

describe("a signal made as a move", () => {
  it("waits until the viewer looks at who made it, then is made for a moment, once", () => {
    const w = new WaitingSignals();
    let r = w.next(table(), at(3), 1000);
    expect(r.showing.size).toBe(0);
    r = w.next(table(), at(3), 9000); // it keeps, however long it takes
    expect(r.showing.size).toBe(0);
    r = w.next(table(), at(2), 10_000);
    expect([...r.showing]).toEqual([[2, "signal_01"]]);
    expect(r.until).toBe(10_000 + BOT_SIGNAL_MS);
    r = w.next(table(), at(2), 10_000 + BOT_SIGNAL_MS);
    expect(r.showing.size).toBe(0);
    r = w.next(table(), at(3), 20_000); // looking away and back doesn't repeat it
    expect(r.showing.size).toBe(0);
    r = w.next(table(), at(2), 21_000);
    expect(r.showing.size).toBe(0);
  });

  it("is made one after another when there are several", () => {
    const w = new WaitingSignals();
    const v = table({
      signals_seen: [signal(2, "signal_01"), signal(2, "signal_12"), signal(3, "signal_05")],
    });
    let r = w.next(v, at(2), 0);
    expect([...r.showing]).toEqual([[2, "signal_01"]]);
    r = w.next(v, at(2), BOT_SIGNAL_MS);
    expect(r.showing.size).toBe(0);
    r = w.next(v, at(2), BOT_SIGNAL_MS + BOT_SIGNAL_GAP_MS);
    expect([...r.showing]).toEqual([[2, "signal_12"]]);
  });

  it("is made whole once looked at, whatever is played or dealt, and the next ones after it", () => {
    const w = new WaitingSignals();
    expect(w.next(table(), at(2), 0).showing.size).toBe(1);
    const card = table({ rounds: played(2, 1, "sword") });
    expect(w.next(card, at(2), 100).showing.get(2)).toBe("signal_01");
    const dealt = table({ hand_number: 2, signals_seen: [signal(2, "signal_05")] });
    expect(w.next(dealt, at(3), 200).showing.get(2)).toBe("signal_01"); // and looking away
    expect(w.next(dealt, at(2), 300).showing.get(2)).toBe("signal_01");
    // Its turn comes although its card is played by then.
    const later = table({ ...dealt, rounds: played(2, 3, "cup") });
    expect(w.next(later, at(2), BOT_SIGNAL_MS).until).toBe(BOT_SIGNAL_MS + BOT_SIGNAL_GAP_MS);
    const r = w.next(later, at(2), BOT_SIGNAL_MS + BOT_SIGNAL_GAP_MS);
    expect([...r.showing]).toEqual([[2, "signal_05"]]);
  });

  it("is dropped once it says nothing: its card is played, or the envido is over", () => {
    const w = new WaitingSignals();
    const ancho = table({ rounds: played(2, 1, "sword") });
    expect(w.next(ancho, at(2), 0).showing.size).toBe(0);
    // Someone else's card, or another one of theirs, leaves it waiting.
    expect(signalStale(table({ rounds: played(3, 1, "sword") }), signal(2, "signal_01"))).toBe(
      false,
    );
    expect(signalStale(table({ rounds: played(2, 4, "cup") }), signal(2, "signal_01"))).toBe(false);
    const envido = signal(2, "signal_12");
    expect(signalStale(table(), envido)).toBe(false);
    expect(signalStale(table({ results: [0] }), envido)).toBe(true);
    expect(signalStale(table({ ended: "x" } as never), envido)).toBe(true);
  });

  it("starts again with each hand, and keeps each hand's own when one person plays several", () => {
    const w = new WaitingSignals();
    expect(w.next(table(), at(2), 0).showing.size).toBe(1);
    expect(w.next(table({ me: 1 }), at(2), 5000).showing.size).toBe(1);
    expect(w.next(table(), at(2), 9000).showing.size).toBe(0);
    expect(w.next(table({ hand_number: 2 }), at(2), 10_000).showing.size).toBe(1);
  });

  it("means the cards of Annex C.2", () => {
    const deck = ["sword", "club", "coin", "cup"].flatMap((suit) =>
      [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map((number) => ({ number, suit })),
    );
    const cards = SIGNALS.map((s) => deck.filter((c) => signalShows(s, c)).length);
    expect(cards).toEqual([1, 1, 1, 1, 4, 4, 2, 0]);
  });
});
