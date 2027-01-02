import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView } from "$lib/api/client";
import { cardId } from "$lib/bots/sim/cards";
import { botFaced, MIRROR_AFTER_MS, TELL_AFTER_MS, TELL_REST_MS, Tells } from "./tells.svelte";
import type { TellChances } from "./tiers";

const SWORD = [cardId(1, "sword"), cardId(4, "club"), cardId(5, "coin")];
const NOTHING = [cardId(4, "sword"), cardId(5, "club"), cardId(6, "coin")];
const ALWAYS = { chance: 1, truth: 1, ms: 1000 };
const NEVER = { chance: 0, truth: 1, ms: 1000 };

const handView = (hand_number: number, played = 0): GameView =>
  ({
    hand_number,
    phase: "playing",
    seats: [{ played: [] }, { played: Array(played).fill({ number: 4, suit: "coin" }) }],
  }) as unknown as GameView;

function sit(chances: TellChances, hand: number[] | null = SWORD, mirrors = false) {
  return new Tells({
    id: "local.1",
    rival: () => ({ seat: 1, chances }),
    mirrors,
    hand: () => (hand ? Promise.resolve(hand) : Promise.reject(new Error("offline"))),
  });
}
const hear = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("the rival's face at the table", () => {
  it("lets a signal slip once a hand, for as long as its league says", async () => {
    const tells = sit(ALWAYS);
    tells.watch(handView(1));
    await hear();
    expect(tells.due).toMatchObject([{ at: "1", signal: "signal_01" }]);
    tells.show("0", 100); // the table is still at the hand before
    expect(tells.due).toHaveLength(1);
    tells.show("1", 100);
    vi.advanceTimersByTime(TELL_AFTER_MS);
    expect(tells.face).toEqual({ seat: 1, signal: "signal_01" });
    vi.advanceTimersByTime(ALWAYS.ms - 1);
    expect(tells.face).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(tells.face).toBeNull();
    tells.watch(handView(1, 1));
    await hear();
    expect(tells.due).toEqual([]);
  });

  it("isn't cut short by a card or a new hand, whose own comes after it", async () => {
    const tells = sit(ALWAYS);
    tells.watch(handView(1));
    await hear();
    tells.show("1", 100);
    vi.advanceTimersByTime(TELL_AFTER_MS + 100);
    tells.watch(handView(1, 1));
    tells.watch(handView(2));
    await hear();
    tells.show("2", 100);
    vi.advanceTimersByTime(ALWAYS.ms - 101);
    expect(tells.face).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(tells.face).toBeNull();
    vi.advanceTimersByTime(TELL_REST_MS + TELL_AFTER_MS);
    expect(tells.face).not.toBeNull();
  });

  it("lets one slip in each duel", async () => {
    const tells = sit(ALWAYS);
    const duel = (...duel: number[]) => ({ ...handView(4), duel }) as GameView;
    tells.watch(duel(0, 1));
    await hear();
    tells.watch(duel(2, 3));
    await hear();
    expect(tells.due.map(({ at }) => at)).toEqual(["4-0-1", "4-2-3"]);
  });

  it("is a bot's, alone against a person", () => {
    const seats = (n: number) => ({ seats: Array(n).fill({}), duel: null as number[] | null });
    const bots = (s: number) => s !== 0;
    expect(botFaced(seats(2) as unknown as GameView, bots)).toBe(1);
    expect(botFaced(seats(4) as unknown as GameView, bots)).toBeNull(); // signals for partners
    const duel = (duel: number[]) => ({ ...seats(6), duel }) as unknown as GameView;
    expect(botFaced(duel([0, 3]), bots)).toBe(3);
    expect(botFaced(duel([1, 4]), bots)).toBeNull();
  });

  it.each([
    ["nothing to show", NOTHING],
    ["cards that never came", null],
  ])("has nothing with %s", async (_, hand) => {
    const tells = sit({ chance: 0.79, truth: 1, ms: 1000 }, hand);
    tells.watch(handView(1));
    await hear();
    expect(tells.due).toEqual([]);
  });

  it("has nothing to say of a hand already begun, nor between hands", async () => {
    const tells = sit(ALWAYS);
    tells.watch({ ...handView(1), phase: null } as GameView);
    tells.watch(handView(1, 1));
    await hear();
    expect(tells.due).toEqual([]);
  });

  it("makes the player's signals back one after another, only where it mirrors", () => {
    const tells = sit(NEVER, SWORD, true);
    tells.watch(handView(1));
    tells.copy("signal_06", 800);
    tells.copy("signal_05", 800);
    vi.advanceTimersByTime(MIRROR_AFTER_MS);
    expect(tells.face?.signal).toBe("signal_06");
    vi.advanceTimersByTime(800);
    expect(tells.face).toBeNull();
    vi.advanceTimersByTime(TELL_REST_MS + MIRROR_AFTER_MS);
    expect(tells.face?.signal).toBe("signal_05");

    const other = sit(NEVER);
    other.watch(handView(1));
    other.copy("signal_06", 800);
    vi.advanceTimersByTime(MIRROR_AFTER_MS);
    expect(other.face).toBeNull();
  });
});
