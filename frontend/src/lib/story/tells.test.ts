import { describe, expect, it } from "vitest";
import { DECK_SIZE, cardId } from "$lib/bots/sim/cards";
import { Rng } from "$lib/bots/sim/rng";
import { CAN_SHOW, rollTell, slip, trueSignals } from "./tells";
import { ROCK, TIER_IDS, TIERS, tellsOf } from "./tiers";

const NOTHING = [cardId(4, "sword"), cardId(5, "club"), cardId(6, "coin")];

describe("a rival's tells", () => {
  it("know what is true of a hand", () => {
    const sword = [cardId(1, "sword"), cardId(3, "coin"), cardId(3, "cup")];
    expect(trueSignals(sword)).toEqual(["signal_01", "signal_05"]);
    expect(trueSignals([cardId(6, "coin"), cardId(5, "coin"), cardId(12, "cup")])).toEqual([
      "signal_12",
    ]);
    expect(trueSignals(NOTHING)).toEqual([]);
  });

  it("know how many hands have something to show", () => {
    let shows = 0;
    let all = 0;
    for (let a = 0; a < DECK_SIZE; a++)
      for (let b = a + 1; b < DECK_SIZE; b++)
        for (let c = b + 1; c < DECK_SIZE; c++) {
          all++;
          if (trueSignals([a, b, c]).length) shows++;
        }
    expect(shows / all).toBeCloseTo(CAN_SHOW, 3);
  });

  const SHARK = TIERS.world.rivals.at(-1)!;
  it.each([
    ...TIER_IDS.map((id) => [id, TIERS[id].tells] as const),
    ["Tiburón", SHARK.tells!] as const,
    ["Roca", ROCK.tells!] as const,
  ])("slip as often as said, and are true as often as said: %s", (_, chances) => {
    const rng = new Rng(7);
    const deck = Array.from({ length: DECK_SIZE }, (_, c) => c);
    const N = 40_000;
    let slips = 0;
    let truths = 0;
    for (let i = 0; i < N; i++) {
      const kind = rollTell(chances, rng);
      if (!kind) continue;
      rng.shuffle(deck);
      const hand = deck.slice(0, 3);
      const signal = slip(kind, hand, rng);
      if (!signal) continue;
      slips++;
      if (trueSignals(hand).includes(signal)) truths++;
    }
    expect(Math.abs(slips / N - chances.chance)).toBeLessThan(0.01);
    expect(Math.abs(truths / slips - chances.truth)).toBeLessThan(0.025);
  });

  it("go by the bot's level outside the story", () => {
    const times = TIER_IDS.map((id) => TIERS[id].tells.ms);
    expect(times).toEqual(times.toSorted((a, b) => b - a)); // harder to read in each league
    expect([times[0], times.at(-1)]).toEqual([1000, 500]);
    expect(tellsOf("deep-32-long~50")).toBe(TIERS.neighborhood.tells);
    expect(tellsOf("team:champion~10")).toBe(TIERS.national.tells);
    expect(tellsOf("sheriff")).toBe(TIERS.world.tells);
  });

  it("show nothing true with nothing to show, but can lie", () => {
    const rng = new Rng(1);
    expect(slip("true", NOTHING, rng)).toBeNull();
    expect(slip("false", NOTHING, rng)).not.toBeNull();
  });
});
