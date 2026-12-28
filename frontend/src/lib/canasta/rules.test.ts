// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { CANASTA_COURSE } from "./course";
import { layHand, meldWidth, stacked } from "./layout";
import {
  bonus,
  canTake,
  cards,
  isWild,
  minimum,
  problem,
  readLays,
  redThrees,
  total,
} from "./rules";
import type { Card } from "./types";

const none = new Map<number, Card[]>();

describe("canasta's rules for the table and the lessons", () => {
  it("counts cards, canastas, the opening and the red threes (T1.3, T4, T6.5, T10.2)", () => {
    expect(total(cards("* 2c Ap Kd 8t 7c 4d 3p"))).toBe(50 + 20 + 20 + 10 + 10 + 5 + 5 + 5);
    expect([-5, 0, 1495, 1500, 2995, 3000].map(minimum)).toEqual([15, 50, 50, 90, 90, 120]);
    expect(bonus(cards("Kp Kc Kd Kt Kp Kc"))).toBe(0);
    expect(bonus(cards("Kp Kc Kd Kt Kp Kc Kd"))).toBe(500);
    expect(bonus(cards("Kp Kc Kd Kt Kp Kc 2d"))).toBe(300);
    expect([redThrees(1, true), redThrees(4, true), redThrees(4, false)]).toEqual([100, 800, -800]);
    expect(() => cards("14p")).toThrow();
  });

  it("knows what a juego is (T6.1, T6.2, T8.5)", () => {
    expect(problem(7, cards("7p 7c *"))).toBeNull();
    expect(problem(7, cards("7p 7c"))).toBe("cards");
    expect(problem(7, cards("7p * 2c"))).toBe("naturals");
    expect(problem(7, cards("7p 7c * * 2c 2d"))).toBe("wilds");
    expect(problem(7, cards("7p 7c 8d"))).toBe("number");
    expect(problem(3, cards("3p 3t 3p"))).toBeNull();
    expect(problem(3, cards("3p 3t 2c"))).toBe("threes");
  });

  it("reads the juegos in a selection", () => {
    const melds = new Map([[9, cards("9p 9c 9d")]]);
    expect(readLays([], none)).toEqual({ lays: null, why: null });
    expect(readLays(cards("9t"), melds).lays).toEqual([{ number: 9, cards: cards("9t") }]);
    expect(readLays(cards("9t 9c"), none).why).toBe("cards");
    expect(readLays(cards("3p 3t 3p"), none).why).toBe("threes");
    expect(readLays(cards("*"), melds).why).toBe("pickWild");
    expect(readLays(cards("*"), melds, 9).lays).toEqual([{ number: 9, cards: cards("*") }]);
    // both could take it, or both need it: it isn't clear
    expect(readLays(cards("Kp Kc Kd Qp Qc Qd *"), none).why).toBe("oneByOne");
    expect(readLays(cards("Kp Kc Qp Qc *"), none).why).toBe("oneByOne");
  });

  it("knows when the pozo can be taken (T7.2 to T7.4)", () => {
    const hand = cards("9p 2c 5d");
    expect(canTake(cards("9d")[0], hand)).toBe(true);
    expect(canTake(cards("9d")[0], hand, { frozen: true })).toBe(false);
    expect(canTake(cards("9d")[0], cards("9p 9c"), { frozen: true })).toBe(true);
    expect(canTake(cards("8d")[0], hand)).toBe(false);
    expect(canTake(cards("8d")[0], hand, { meld: true })).toBe(true);
    expect(canTake(cards("3p")[0], cards("3p 3t"))).toBe(false);
    expect(canTake(cards("2p")[0], cards("2c 2d"))).toBe(false);
  });
});

describe("where canasta's cards lie", () => {
  const long = cards(Array.from({ length: 30 }, (_, i) => `${4 + Math.floor(i / 4)}p`).join(" "));

  it("keeps a hand inside its room, in rows when it must", () => {
    const one = layHand(long.slice(0, 11), 360, 60, 22);
    expect(one.rows).toBe(1);
    const many = layHand(long, 360, 60, 22);
    expect(many.rows).toBe(3);
    for (const { places } of [one, many])
      for (const p of places) {
        expect(p.x).toBeGreaterThanOrEqual(-0.01);
        expect(p.x + 60).toBeLessThanOrEqual(360.01);
      }
  });

  it("puts equal numbers closer together", () => {
    const { places } = layHand(cards("9p 9c Kd"), 100, 50, 15);
    expect(places[1].x - places[0].x).toBeLessThan(places[2].x - places[1].x);
    expect(layHand([], 100, 50, 15)).toEqual({ places: [], rows: 1 });
  });

  it("shows a juego's number on top, and a canasta's kind by its colour", () => {
    expect(isWild(stacked(cards("9p 9c 2d")).at(-1)!)).toBe(false);
    expect(stacked(cards("9c 9p 9d 9t 9p 9c 9t")).at(-1)!.suit).toMatch(/heart|diamond/);
    expect(stacked(cards("9c 9p 9d 9t 9p 9c *")).at(-1)!.suit).toMatch(/spade|club/);
  });

  it("sizes the juegos so that all of them fit", () => {
    expect(meldWidth(370, 1000, [3, 3], 74)).toBeCloseTo(370 / (5 * 1.14));
    expect(meldWidth(370, 1000, Array(10).fill(3), 74)).toBeLessThan(33);
    expect(meldWidth(1000, 100, [6], 74)).toBeLessThan(meldWidth(1000, 100, [7], 74));
    expect(meldWidth(2000, 1000, [3], 74)).toBe(74);
  });
});

describe("canasta's course", () => {
  it("holds together", () => {
    expect(courseProblems(CANASTA_COURSE)).toEqual([]);
    expect(CANASTA_COURSE.levels.map((x) => x.id)).toEqual(["juegos", "pozo", "cortar"]);
  });

  it("has the answers its explanations give", () => {
    const answers = CANASTA_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 0, null, 0, 105, 2, null],
      [null, 0, null, 1, 0, 1],
      [null, 1, null, 200, 505, null],
    ]);
  });

  it("practises one on one against a fácil bot", () => {
    const practice = CANASTA_COURSE.levels[0].practice as TablePractice;
    expect(practice.body({ name: "Ana", character: null })).toMatchObject({
      format: "mano_a_mano",
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
