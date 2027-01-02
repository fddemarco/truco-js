// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DISCARD } from "../../chinchon/sim/game";
import { deck } from "../../chinchon/sim/melds";
import { CongaMatch, type CongaHand } from "./game";

// What the recorded tables (golden.test.ts) hardly ever have.
describe("conga's refusals to cut", () => {
  const id = (number: number, suit: number) => suit * 12 + number - 1;
  // Two runs, a loose 4, and the 12 to put face down.
  const cards = [1, 2, 3].map((n) => id(n, 0)).concat([5, 6, 7].map((n) => id(n, 1)));
  const held = [...cards, id(4, 3), id(12, 3)];

  function dealt(score: number, throws: number): CongaHand {
    const config = { players: 2, deck: 40, limit: 100, minusTen: true, rejoin: true } as const;
    const match = new CongaMatch({ ...config, congaJokers: true }, 1);
    match.scores = [score, 0];
    const hand = match.deal(deck(40, true)) as CongaHand;
    hand.hands[0] = [...held];
    hand.throws = throws;
    hand.phase = DISCARD;
    return hand;
  }

  it("lets a seat cut that ends at the limit, and none over it (K6.4)", () => {
    expect(dealt(96, 2).cutWith(0, id(12, 3))?.points).toBe(4);
    expect(dealt(96, 2).noCut(0)).toBeNull();
    expect(dealt(97, 2).cutWith(0, id(12, 3))).toBeNull();
    expect(dealt(97, 2).noCut(0)).toBe("limit");
  });

  it("lets nobody cut until everyone has thrown a card (K6.2)", () => {
    expect(dealt(0, 1).noCut(0)).toBe("first_round");
    expect(dealt(0, 2).noCut(0)).toBeNull();
  });
});
