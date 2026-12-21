// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captures, count, newDeck, Partida, setenta, VALUE, type Move } from "./game.ts";

type Golden = {
  seed: number;
  players: number;
  teams: number;
  target: number;
  winner: number;
  hands: {
    dealer: number;
    deck: number[];
    steps: [number, number, number[], string[]][];
    count: number[][];
    score: number[];
  }[];
};

const golden: Golden[] = readFileSync(new URL("./golden/escoba.jsonl", import.meta.url), "utf8")
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));

const key = (m: Move) => `${m.card}:${[...m.take].sort((a, b) => a - b).join(".")}`;

describe("the escoba sim replays the Python engine's games", () => {
  it("has games in every format", () => {
    expect(new Set(golden.map((g) => g.players))).toEqual(new Set([2, 3, 4]));
  });

  for (const g of golden) {
    it(`partida ${g.seed}: ${g.players} players to ${g.target}`, () => {
      const partida = new Partida(
        { players: g.players, teams: g.teams },
        g.target,
        g.hands[0].dealer,
      );
      for (const h of g.hands) {
        const hand = partida.deal(h.deck);
        expect(hand.dealer).toBe(h.dealer);
        for (const [seat, card, take, legal] of h.steps) {
          expect(hand.toAct).toBe(seat);
          expect(hand.legal(seat).map(key).sort()).toEqual(legal);
          hand.play(seat, { card, take });
        }
        expect(hand.finished).toBe(true);
        expect(hand.result!.map((c) => [c.cartas, c.oros, c.siete, c.setenta, c.escobas])).toEqual(
          h.count,
        );
        partida.close();
        expect(partida.score).toEqual(h.score);
      }
      expect(partida.winner).toBe(g.winner);
    });
  }
});

describe("escoba's rules on ids", () => {
  it("values, captures and setenta (E1.2, E5.2, E8.4)", () => {
    // ids: suit x 10 + index of 1-7, 10-12; espada 0, basto 1, oro 2, copa 3
    expect([0, 6, 7, 8, 9].map((i) => VALUE[i])).toEqual([1, 7, 8, 9, 10]);
    expect(captures(6, [4, 12, 9])).toEqual([[4, 12]]); // 7 + 5 + 3
    expect(setenta([26, 35, 0, 19])).toBe(21 + 18 + 16 + 10);
    expect(setenta([26, 35, 0])).toBe(-1);
    expect(newDeck()).toHaveLength(40);
  });

  it("gives no point on a tie, and the setenta to four sevens (E8.4, E8.6)", () => {
    const c = count(
      [
        [6, 16, 26, 36],
        [0, 10, 20, 30],
      ],
      [0, 1],
    );
    expect(c.map((x) => x.setenta)).toEqual([1, 0]);
    expect(c.map((x) => x.cartas)).toEqual([0, 0]);
    expect(c[1].total).toBe(1);
  });
});
