import { describe, expect, it } from "vitest";
import type { GameView, SenaSeenView } from "$lib/api/client";
import { SENAS } from "$lib/avatar/avatar";
import { BOT_SENA_GAP_MS, BOT_SENA_MS, senaShows, senaStale, WaitingSenas } from "./waiting";

const sena = (seat: number, code: string): SenaSeenView =>
  ({ seat, sena: code, ronda: 0 }) as SenaSeenView;

const table = (over: Partial<GameView> = {}): GameView =>
  ({
    me: 0,
    hand_number: 1,
    duel: null,
    senas_seen: [sena(2, "sena_01")],
    rounds: [[]],
    results: [],
    envido: null,
    ended: null,
    ...over,
  }) as unknown as GameView;

const played = (seat: number, number: number, suit: string) =>
  [[{ seat, card: { number, suit } }]] as unknown as GameView["rounds"];

const at = (seat: number) => (s: number) => s === seat;

describe("a seña made as a move", () => {
  it("waits until the viewer looks at who made it, then is made for a moment, once", () => {
    const w = new WaitingSenas();
    let r = w.next(table(), at(3), 1000);
    expect([[...r.showing], [...r.waiting], r.seen]).toEqual([[], [2], []]);
    r = w.next(table(), at(3), 9000); // it keeps, however long it takes
    expect([...r.waiting]).toEqual([2]);
    r = w.next(table(), at(2), 10_000);
    expect([[...r.showing], [...r.waiting]]).toEqual([[[2, "sena_01"]], []]);
    expect(r.until).toBe(10_000 + BOT_SENA_MS);
    expect(r.seen).toHaveLength(1);
    r = w.next(table(), at(2), 10_000 + BOT_SENA_MS);
    expect(r.showing.size).toBe(0);
    r = w.next(table(), at(3), 20_000); // looking away and back doesn't repeat it
    expect(r.waiting.size).toBe(0);
    r = w.next(table(), at(2), 21_000);
    expect(r.showing.size).toBe(0);
    expect(r.seen).toHaveLength(1);
  });

  it("is made one after another when there are several", () => {
    const w = new WaitingSenas();
    const v = table({ senas_seen: [sena(2, "sena_01"), sena(2, "sena_12"), sena(3, "sena_05")] });
    let r = w.next(v, at(2), 0);
    expect([[...r.showing], [...r.waiting]]).toEqual([[[2, "sena_01"]], [3]]);
    r = w.next(v, at(2), BOT_SENA_MS);
    expect(r.showing.size).toBe(0);
    r = w.next(v, at(2), BOT_SENA_MS + BOT_SENA_GAP_MS);
    expect([...r.showing]).toEqual([[2, "sena_12"]]);
    expect(r.seen.map((s) => s.sena)).toEqual(["sena_01", "sena_12"]);
  });

  it("is dropped once it says nothing: its card is played, or the envido is over", () => {
    const w = new WaitingSenas();
    const ancho = table({ rounds: played(2, 1, "espada") });
    expect(w.next(ancho, at(3), 0).waiting.size).toBe(0);
    expect(w.next(ancho, at(2), 0).showing.size).toBe(0);
    // Someone else's card, or another one of theirs, leaves it waiting.
    expect(w.next(table({ rounds: played(3, 1, "espada") }), at(3), 0).waiting.size).toBe(1);
    expect(w.next(table({ rounds: played(2, 4, "copa") }), at(3), 0).waiting.size).toBe(1);
    const envido = sena(2, "sena_12");
    expect(senaStale(table(), envido)).toBe(false);
    expect(senaStale(table({ results: [0] }), envido)).toBe(true);
    expect(senaStale(table({ ended: "x" } as never), envido)).toBe(true);
  });

  it("starts again with each mano, and keeps each hand's own when one person plays several", () => {
    const w = new WaitingSenas();
    expect(w.next(table(), at(2), 0).showing.size).toBe(1);
    expect(w.next(table({ me: 1 }), at(2), 5000).showing.size).toBe(1);
    expect(w.next(table(), at(2), 9000).showing.size).toBe(0);
    expect(w.next(table({ hand_number: 2 }), at(2), 10_000).showing.size).toBe(1);
  });

  it("means the cards of Anexo C.2", () => {
    const deck = ["espada", "basto", "oro", "copa"].flatMap((suit) =>
      [1, 2, 3, 4, 5, 6, 7, 10, 11, 12].map((number) => ({ number, suit })),
    );
    const cards = SENAS.map((s) => deck.filter((c) => senaShows(s, c)).length);
    expect(cards).toEqual([1, 1, 1, 1, 4, 4, 2, 0]);
  });
});
