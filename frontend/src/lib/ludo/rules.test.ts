// @vitest-environment node
import { describe, expect, it } from "vitest";
import { offerAt, placed, spotOf, turned, wayOf, type Offer } from "./board";
import cases from "./cases.json";
import { eaten, LAST, META, SALIDA, landing, type Side } from "./rules";

describe("the browser's rules", () => {
  it("move and eat as the engine does (L3 to L6)", () => {
    for (const { sides, seat, die, barreras, can } of cases) {
      const found = sides[seat].tokens.map((_, token) => {
        const end = landing(sides, seat, token, die, barreras);
        if (end === null) return null;
        return { end, eats: eaten(sides, seat, end).map((e) => [e.seat, e.token]) };
      });
      expect(found).toEqual(can);
    }
  });
});

describe("the board", () => {
  it("has every step of the way beside the one before", () => {
    for (let arm = 0; arm < 4; arm++) {
      const way = wayOf(arm, SALIDA, META - 1);
      expect(new Set(way.map(String)).size).toBe(way.length);
      for (let i = 1; i < way.length; i++) {
        const [dx, dz] = [way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]].map(Math.abs);
        expect(Math.max(dx, dz)).toBe(1); // a corner is crossed on the slant
      }
    }
  });

  it("goes clockwise: the next colour's salida comes thirteen squares later", () => {
    for (let arm = 0; arm < 4; arm++) {
      expect(spotOf(arm, SALIDA + 13)).toEqual(spotOf((arm + 1) % 4, SALIDA));
      expect(spotOf(arm, LAST)).toEqual(turned([0, 7], arm));
    }
  });

  it("is turned so the player's arm is the near one", () => {
    const sides: Side[] = [
      { arm: 0, tokens: [1] },
      { arm: 2, tokens: [1] },
    ];
    expect(placed(sides, 2)[1].at).toEqual(placed(sides, 0)[0].at);
  });

  it("makes room for tokens that share a square", () => {
    const [a, b, alone] = placed([{ arm: 0, tokens: [5, 5, 9] }], 0);
    expect(a.at).not.toEqual(b.at);
    expect(a.size).toBeLessThan(alone.size);
  });

  it("takes a tap near a token or where it would stop, and none far away", () => {
    const offer = (token: number, x: number): Offer => ({
      seat: 0,
      token,
      from: [x, 0],
      to: [x, 3],
      eats: false,
    });
    const offers = [offer(0, 0), offer(1, 2)];
    expect(offerAt(offers, [1.4, 0.3])?.token).toBe(1);
    expect(offerAt(offers, [0.2, 2.6])?.token).toBe(0);
    expect(offerAt(offers, [5, 5])).toBeNull();
  });
});
