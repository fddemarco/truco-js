// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "./actions.ts";
import { RANK, cardId, tanto } from "./cards.ts";
import { Duel, FINISHED, PARDA } from "./duel.ts";
import { Partido } from "./partido.ts";
import { Rng } from "./rng.ts";
import golden from "./golden/pica_pica.jsonl?raw";

type Step = [seat: number, action: number, legal: number[], points: number[]];
type Golden = {
  seed: number;
  target: number;
  manos: { dealer: number; cards: number[][]; steps: Step[]; score: number[] }[];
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
  it.each(GOLDEN.map((g) => [g.seed, g] as const))("partido %i", (_, g) => {
    const p = new Partido(g.target, g.manos[0].dealer);
    for (const [m, mano] of g.manos.entries()) {
      expect(p.dealer, `mano ${m} dealer`).toBe(mano.dealer);
      const d = p.deal(null, [...mano.cards[0], ...mano.cards[1]]);
      for (const [i, [seat, action, legal, points]] of mano.steps.entries()) {
        const where = `mano ${m} step ${i}`;
        expect(d.toAct, where).toBe(seat);
        expect(legalOf(d), where).toEqual(legal);
        d.apply(action);
        expect([...d.points], where).toEqual(points);
      }
      expect(d.finished, `mano ${m} finished`).toBe(true);
      p.close();
      expect([...p.score], `mano ${m} score`).toEqual(mano.score);
    }
    expect(p.winner).toBe(g.winner);
  });
});

const c = cardId;

function duel(seat0: number[], seat1: number[], mano = 0, scores = [0, 0], target = 30): Duel {
  return new Duel().deal([...seat0, ...seat1], mano, scores[0], scores[1], target);
}

describe("cards", () => {
  it("ranks the truco hierarchy (Anexo A)", () => {
    expect(RANK[c(1, "espada")]).toBe(14);
    expect(RANK[c(7, "oro")]).toBe(11);
    expect(RANK[c(7, "copa")]).toBe(RANK[c(7, "basto")]);
    expect(RANK[c(4, "copa")]).toBe(1);
  });

  it("counts the tanto, the best two of three of a suit, figuras 0 (11.1, 1.6)", () => {
    expect(tanto(c(7, "oro"), c(6, "oro"), c(5, "oro"))).toBe(33);
    expect(tanto(c(12, "copa"), c(11, "copa"), c(1, "oro"))).toBe(20);
    expect(tanto(c(12, "copa"), c(4, "oro"), c(1, "espada"))).toBe(4);
  });
});

describe("a mano one against one (strict)", () => {
  it("after a parda the next ronda decides, and the mano starts it (7.6)", () => {
    const d = duel(
      [c(3, "oro"), c(4, "oro"), c(5, "oro")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
    );
    d.apply(c(3, "oro"));
    d.apply(c(3, "copa"));
    expect(d.results[0]).toBe(PARDA);
    expect(d.toAct).toBe(0);
    d.apply(c(4, "oro"));
    d.apply(c(6, "copa"));
    expect(d.phase).toBe(FINISHED);
    expect(d.winner).toBe(1);
    expect([...d.points]).toEqual([0, 1]);
  });

  it("a raise as an answer accepts the level below (12.1)", () => {
    const d = duel(
      [c(1, "espada"), c(4, "oro"), c(5, "oro")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
    );
    d.apply(A.TRUCO);
    d.apply(A.RETRUCO);
    expect(d.trucoAccepted).toBe(1);
    d.apply(A.NO_QUIERO);
    expect([...d.points]).toEqual([0, 2]);
  });

  it("envido querido is said from the mano; a losing pie says son buenas (11.5)", () => {
    const d = duel(
      [c(7, "oro"), c(6, "oro"), c(5, "copa")],
      [c(1, "copa"), c(2, "copa"), c(4, "oro")],
    );
    d.apply(A.ENVIDO);
    d.apply(A.QUIERO);
    expect([...d.said]).toEqual([33, -1]);
    expect([...d.points]).toEqual([2, 0]);
  });

  it("falta envido in buenas is what the leader lacks (11.3)", () => {
    const d = duel(
      [c(7, "oro"), c(6, "oro"), c(5, "copa")],
      [c(1, "copa"), c(2, "copa"), c(4, "oro")],
      0,
      [10, 20],
    );
    d.apply(A.FALTA_ENVIDO);
    d.apply(A.QUIERO);
    expect(d.points[0]).toBe(10);
  });

  it("copyFrom is an independent snapshot", () => {
    const d = duel(
      [c(1, "espada"), c(4, "oro"), c(5, "oro")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
    );
    const s = new Duel().copyFrom(d);
    d.apply(A.TRUCO);
    expect(s.trucoLevel).toBe(0);
    expect(legalOf(s)).not.toEqual(legalOf(d));
  });
});

describe("random partidos", () => {
  it("always end with a winner at the target", () => {
    const rng = new Rng(7);
    const legal = new Int8Array(A.MAX_LEGAL);
    for (let k = 0; k < 200; k++) {
      const p = new Partido(30, k % 2);
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) d.apply(legal[rng.int(d.legal(legal))]);
        p.close();
      }
      expect(p.score[p.winner]).toBe(30);
    }
  });
});
