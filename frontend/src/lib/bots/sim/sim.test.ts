// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "./actions.ts";
import { RANK, cardId, tally } from "./cards.ts";
import { Duel, FINISHED, TIE } from "./duel.ts";
import { Match } from "./match.ts";
import { Rng } from "./rng.ts";
import golden from "./golden/pica_pica.jsonl?raw";

type Step = [seat: number, action: number, legal: number[], points: number[]];
type Golden = {
  seed: number;
  target: number;
  hands: { dealer: number; cards: number[][]; steps: Step[]; score: number[] }[];
  winner: number;
};

const GOLDEN: Golden[] = golden
  .trim()
  .split("\n")
  .map((line) => JSON.parse(line));

const legalOf = (d: Duel): number[] => {
  const out: number[] = [];
  const n = d.legal(out);
  return out.slice(0, n).sort((a, b) => a - b);
};

describe("parity with the Python engine (experiments/golden_games.py)", () => {
  it.each(GOLDEN.map((g) => [g.seed, g] as const))("match %i", (_, g) => {
    const p = new Match(g.target, g.hands[0].dealer);
    for (const [m, record] of g.hands.entries()) {
      expect(p.dealer, `hand ${m} dealer`).toBe(record.dealer);
      const d = p.deal(null, [...record.cards[0], ...record.cards[1]]);
      for (const [i, [seat, action, legal, points]] of record.steps.entries()) {
        const where = `hand ${m} step ${i}`;
        expect(d.toAct, where).toBe(seat);
        expect(legalOf(d), where).toEqual(legal);
        d.apply(action);
        expect([...d.points], where).toEqual(points);
      }
      expect(d.finished, `hand ${m} finished`).toBe(true);
      p.close();
      expect([...p.score], `hand ${m} score`).toEqual(record.score);
    }
    expect(p.winner).toBe(g.winner);
  });
});

const c = cardId;

function duel(seat0: number[], seat1: number[], record = 0, scores = [0, 0], target = 30): Duel {
  return new Duel().deal([...seat0, ...seat1], record, scores[0], scores[1], target);
}

describe("cards", () => {
  it("ranks the truco hierarchy (Annex A)", () => {
    expect(RANK[c(1, "sword")]).toBe(14);
    expect(RANK[c(7, "coin")]).toBe(11);
    expect(RANK[c(7, "cup")]).toBe(RANK[c(7, "club")]);
    expect(RANK[c(4, "cup")]).toBe(1);
  });

  it("counts the tally, the best two of three of a suit, face cards 0 (11.1, 1.6)", () => {
    expect(tally(c(7, "coin"), c(6, "coin"), c(5, "coin"))).toBe(33);
    expect(tally(c(12, "cup"), c(11, "cup"), c(1, "coin"))).toBe(20);
    expect(tally(c(12, "cup"), c(4, "coin"), c(1, "sword"))).toBe(4);
  });
});

describe("a hand one against one (strict)", () => {
  it("after a tie the next round decides, and the hand starts it (7.6)", () => {
    const d = duel(
      [c(3, "coin"), c(4, "coin"), c(5, "coin")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
    );
    d.apply(c(3, "coin"));
    d.apply(c(3, "cup"));
    expect(d.results[0]).toBe(TIE);
    expect(d.toAct).toBe(0);
    d.apply(c(4, "coin"));
    d.apply(c(6, "cup"));
    expect(d.phase).toBe(FINISHED);
    expect(d.winner).toBe(1);
    expect([...d.points]).toEqual([0, 1]);
  });

  it("a raise as an answer accepts the level below (12.1)", () => {
    const d = duel(
      [c(1, "sword"), c(4, "coin"), c(5, "coin")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
    );
    d.apply(A.TRUCO);
    d.apply(A.RETRUCO);
    expect(d.trucoAccepted).toBe(1);
    d.apply(A.NO_QUIERO);
    expect([...d.points]).toEqual([0, 2]);
  });

  it("envido accepted is said from the opener; a losing pie says son buenas (11.5)", () => {
    const d = duel(
      [c(7, "coin"), c(6, "coin"), c(5, "cup")],
      [c(1, "cup"), c(2, "cup"), c(4, "coin")],
    );
    d.apply(A.ENVIDO);
    d.apply(A.QUIERO);
    expect([...d.said]).toEqual([33, -1]);
    expect([...d.points]).toEqual([2, 0]);
  });

  it("falta envido in the upper half is what the leader lacks (11.3)", () => {
    const d = duel(
      [c(7, "coin"), c(6, "coin"), c(5, "cup")],
      [c(1, "cup"), c(2, "cup"), c(4, "coin")],
      0,
      [10, 20],
    );
    d.apply(A.FALTA_ENVIDO);
    d.apply(A.QUIERO);
    expect(d.points[0]).toBe(10);
  });

  it("copyFrom is an independent snapshot", () => {
    const d = duel(
      [c(1, "sword"), c(4, "coin"), c(5, "coin")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
    );
    const s = new Duel().copyFrom(d);
    d.apply(A.TRUCO);
    expect(s.trucoLevel).toBe(0);
    expect(legalOf(s)).not.toEqual(legalOf(d));
  });
});

describe("random matches", () => {
  it("always end with a winner at the target", () => {
    const rng = new Rng(7);
    const legal = new Int8Array(A.MAX_LEGAL);
    for (let k = 0; k < 200; k++) {
      const p = new Match(30, k % 2);
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) d.apply(legal[rng.int(d.legal(legal))]);
        p.close();
      }
      expect(p.score[p.winner]).toBe(30);
    }
  });
});
