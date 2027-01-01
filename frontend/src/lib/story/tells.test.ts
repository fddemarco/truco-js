import { describe, expect, it } from "vitest";
import { DECK_SIZE, cardId } from "$lib/bots/sim/cards";
import { Rng } from "$lib/bots/sim/rng";
import { CAN_SHOW, rollTell, slip, trueSenas } from "./tells";
import { ROCA, TIER_IDS, TIERS, tellsOf } from "./tiers";

const NOTHING = [cardId(4, "espada"), cardId(5, "basto"), cardId(6, "oro")];

describe("a rival's tells", () => {
  it("know what is true of a hand", () => {
    const sword = [cardId(1, "espada"), cardId(3, "oro"), cardId(3, "copa")];
    expect(trueSenas(sword)).toEqual(["sena_01", "sena_05"]);
    expect(trueSenas([cardId(6, "oro"), cardId(5, "oro"), cardId(12, "copa")])).toEqual([
      "sena_12",
    ]);
    expect(trueSenas(NOTHING)).toEqual([]);
  });

  it("know how many hands have something to show", () => {
    let shows = 0;
    let all = 0;
    for (let a = 0; a < DECK_SIZE; a++)
      for (let b = a + 1; b < DECK_SIZE; b++)
        for (let c = b + 1; c < DECK_SIZE; c++) {
          all++;
          if (trueSenas([a, b, c]).length) shows++;
        }
    expect(shows / all).toBeCloseTo(CAN_SHOW, 3);
  });

  const TIBURON = TIERS.mundial.rivals.at(-1)!;
  it.each([
    ...TIER_IDS.map((id) => [id, TIERS[id].tells] as const),
    ["Tiburón", TIBURON.tells!] as const,
    ["Roca", ROCA.tells!] as const,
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
      const sena = slip(kind, hand, rng);
      if (!sena) continue;
      slips++;
      if (trueSenas(hand).includes(sena)) truths++;
    }
    expect(Math.abs(slips / N - chances.chance)).toBeLessThan(0.01);
    expect(Math.abs(truths / slips - chances.truth)).toBeLessThan(0.025);
  });

  it("go by the bot's level outside the story", () => {
    expect(tellsOf("deep-32-long~50")).toBe(TIERS.barrial.tells);
    expect(tellsOf("team:champion~10")).toBe(TIERS.nacional.tells);
    expect(tellsOf("sheriff")).toBe(TIERS.mundial.tells);
  });

  it("show nothing true with nothing to show, but can lie", () => {
    const rng = new Rng(1);
    expect(slip("true", NOTHING, rng)).toBeNull();
    expect(slip("false", NOTHING, rng)).not.toBeNull();
  });
});
