import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { GameView } from "$lib/api/client";
import { cardId } from "$lib/bots/sim/cards";
import {
  botFaced,
  MIRROR_AFTER_MS,
  TELL_AFTER_MS,
  TELL_MS,
  TELL_REST_MS,
  Tells,
} from "./tells.svelte";
import type { TellChances } from "./tiers";

const SWORD = [cardId(1, "espada"), cardId(4, "basto"), cardId(5, "oro")];
const NOTHING = [cardId(4, "espada"), cardId(5, "basto"), cardId(6, "oro")];
const ALWAYS = { chance: 1, truth: 1 };
const NEVER = { chance: 0, truth: 1 };

const mano = (hand_number: number, played = 0): GameView =>
  ({
    hand_number,
    phase: "playing",
    seats: [{ played: [] }, { played: Array(played).fill({ number: 4, suit: "oro" }) }],
  }) as unknown as GameView;

function sit(chances: TellChances, hand: number[] | null = SWORD, mirrors = false) {
  const release = vi.fn();
  const tells = new Tells({
    id: "local.1",
    rival: () => ({ seat: 1, chances }),
    mirrors,
    hand: () => (hand ? Promise.resolve(hand) : Promise.reject(new Error("offline"))),
    release,
  });
  return { tells, release };
}
const hear = () => vi.advanceTimersByTimeAsync(0);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("the rival's face at the table", () => {
  it("lets a seña slip once a mano, and the rival waits for it", async () => {
    const { tells, release } = sit(ALWAYS);
    expect(tells.holds(mano(1))).toBe(true);
    await hear();
    expect(tells.due).toEqual({ at: "1", sena: "sena_01" });
    tells.show(100);
    vi.advanceTimersByTime(TELL_AFTER_MS);
    expect(tells.sena).toBe("sena_01");
    expect(tells.holds(mano(1))).toBe(true);
    vi.advanceTimersByTime(TELL_MS);
    expect(tells.sena).toBeNull();
    vi.advanceTimersByTime(TELL_REST_MS);
    expect(release).toHaveBeenCalledOnce();
    expect(tells.holds(mano(1))).toBe(false);
    expect(tells.holds(mano(2))).toBe(true);
  });

  it("lets one slip in each duelo, and never leaves the next one waiting", async () => {
    const { tells } = sit(ALWAYS);
    const duelo = (...duel: number[]) => ({ ...mano(4), duel }) as GameView;
    expect(tells.holds(duelo(0, 1))).toBe(true);
    await hear();
    expect(tells.due?.at).toBe("4-0-1");
    // Over before the table showed it: the next one has its own.
    expect(tells.holds(duelo(2, 3))).toBe(true);
    expect(tells.due).toBeNull();
    await hear();
    expect(tells.due?.at).toBe("4-2-3");
  });

  it("is a bot's, alone against a person", () => {
    const seats = (n: number) => ({ seats: Array(n).fill({}), duel: null as number[] | null });
    const bots = (s: number) => s !== 0;
    expect(botFaced(seats(2) as unknown as GameView, bots)).toBe(1);
    expect(botFaced(seats(4) as unknown as GameView, bots)).toBeNull(); // señas for partners
    const duelo = (duel: number[]) => ({ ...seats(6), duel }) as unknown as GameView;
    expect(botFaced(duelo([0, 3]), bots)).toBe(3);
    expect(botFaced(duelo([1, 4]), bots)).toBeNull();
  });

  it.each([
    ["nothing to show", NOTHING],
    ["cards that never came", null],
  ])("doesn't keep the table waiting with %s", async (_, hand) => {
    const { tells, release } = sit({ chance: 0.79, truth: 1 }, hand);
    expect(tells.holds(mano(1))).toBe(true);
    await hear();
    expect(tells.due).toBeNull();
    expect(release).toHaveBeenCalledOnce();
    expect(tells.holds(mano(1))).toBe(false);
  });

  it("has nothing to say of a mano already begun, nor between manos", () => {
    const { tells } = sit(ALWAYS);
    expect(tells.holds({ ...mano(1), phase: null } as GameView)).toBe(false);
    expect(tells.holds(mano(1, 1))).toBe(false);
  });

  it("makes the player's seña back, only where it mirrors", () => {
    const { tells } = sit(NEVER, SWORD, true);
    tells.copy("sena_06", 800);
    vi.advanceTimersByTime(MIRROR_AFTER_MS);
    expect(tells.sena).toBe("sena_06");
    vi.advanceTimersByTime(800);
    expect(tells.sena).toBeNull();

    const other = sit(NEVER).tells;
    other.copy("sena_06", 800);
    vi.advanceTimersByTime(MIRROR_AFTER_MS);
    expect(other.sena).toBeNull();
  });

  it("makes it back after its own", async () => {
    const { tells } = sit(ALWAYS, SWORD, true);
    tells.holds(mano(1));
    await hear();
    tells.show(100);
    tells.copy("sena_06", 800);
    vi.advanceTimersByTime(TELL_AFTER_MS);
    expect(tells.sena).toBe("sena_01");
    vi.advanceTimersByTime(TELL_MS + TELL_REST_MS + MIRROR_AFTER_MS);
    expect(tells.sena).toBe("sena_06");
  });
});
