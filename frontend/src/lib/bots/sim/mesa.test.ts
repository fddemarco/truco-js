// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "./actions.ts";
import { cardId as c } from "./cards.ts";
import { Mesa, MesaPartido, NOS_VAMOS, SENA, PARDA, FINISHED } from "./mesa.ts";
import { Rng } from "./rng.ts";
import parejas from "./golden/parejas.jsonl?raw";
import redonda from "./golden/redonda.jsonl?raw";

type Step = [seat: number, action: number, legal: number[], points: number[], seen?: number[]];
type Golden = {
  seed: number;
  target: number;
  manos: { dealer: number; cards: number[][]; steps: Step[]; score: number[] }[];
  winner: number;
};

const parse = (raw: string): Golden[] =>
  raw
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

const legalOf = (m: Mesa): number[] => {
  const out: number[] = [];
  const n = m.legal(out);
  return out.slice(0, n).sort((a, b) => a - b);
};

describe.each([
  ["parejas", 4, parse(parejas)],
  ["redonda", 6, parse(redonda)],
] as const)("parity with the Python engine: %s", (_, players, games) => {
  it.each(games.map((g) => [g.seed, g] as const))("partido %i", (_, g) => {
    const p = new MesaPartido(players, g.target, g.manos[0].dealer);
    for (const [k, mano] of g.manos.entries()) {
      expect(p.dealer, `mano ${k} dealer`).toBe(mano.dealer);
      const m = p.deal(null, mano.cards.flat());
      for (const [i, [seat, action, legal, points, seen]] of mano.steps.entries()) {
        const where = `mano ${k} step ${i}`;
        expect(m.toAct, where).toBe(seat);
        expect(legalOf(m), where).toEqual(legal);
        if (seen) m.forceSeen = seen.reduce((mask, s) => mask | (1 << s), 0);
        m.apply(action);
        expect([...m.points], where).toEqual(points);
      }
      expect(m.finished, `mano ${k} finished`).toBe(true);
      p.close();
      expect([...p.score], `mano ${k} score`).toEqual(mano.score);
    }
    expect(p.winner).toBe(g.winner);
  });
});

function mesa(hands: number[][], mano = 0): Mesa {
  return new Mesa().deal(hands.flat(), hands.length, mano, 0, 0);
}

describe("a mano redonda with partners (strict)", () => {
  const four = () =>
    mesa([
      [c(1, "espada"), c(4, "oro"), c(5, "oro")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(7, "oro"), c(4, "basto"), c(5, "basto")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ]);

  it("one player going to the mazo is not the team's answer (8.5)", () => {
    const m = four();
    m.apply(A.MAZO); // seat 0 leaves; seat 2 plays on for team 0
    expect(m.isActive(0)).toBe(false);
    expect(m.finished).toBe(false);
    expect(m.toAct).toBe(1);
  });

  it("nos vamos al mazo takes the whole team out", () => {
    const m = four();
    m.apply(NOS_VAMOS);
    expect(m.phase).toBe(FINISHED);
    expect(m.winner).toBe(1);
    expect([...m.points]).toEqual([0, 1]);
  });

  it("the first rival after the chanter answers (10.1)", () => {
    const m = four();
    m.apply(c(1, "espada"));
    m.apply(A.TRUCO); // seat 1 sings
    expect(m.toAct).toBe(2);
  });

  it("rivals tied on the top card make a parda (7.3)", () => {
    const m = mesa([
      [c(3, "oro"), c(4, "oro"), c(5, "oro")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(4, "espada"), c(4, "basto"), c(5, "basto")],
      [c(5, "espada"), c(6, "oro"), c(12, "copa")],
    ]);
    for (const card of [c(3, "oro"), c(3, "copa"), c(4, "espada"), c(5, "espada")]) m.apply(card);
    expect(m.results[0]).toBe(PARDA);
    expect(m.toAct).toBe(0); // after a parda the mano starts (7.6)
  });

  it("a seña reaches only faces across the table, senasPerTurn a turn (14.4)", () => {
    const m = four();
    m.rng = new Rng(1);
    m.noticeP = 1;
    m.leakQ = 0;
    m.apply(SENA); // seat 0 (side 0: seats 0-1); across: 2 (partner) and 3 (rival)
    expect(m.nSeen).toBe(1);
    expect(m.seenBy[0]).toBe(2);
    expect(m.toAct).toBe(0);
    m.apply(SENA + 1);
    m.apply(SENA + 2);
    expect(legalOf(m).some((a) => a >= SENA)).toBe(false); // 3 by default
    m.apply(c(1, "espada"));
    expect(legalOf(m).some((a) => a >= SENA)).toBe(true); // a new turn
    const one = four();
    one.rng = new Rng(1);
    one.senasPerTurn = 1;
    one.apply(SENA);
    expect(legalOf(one).some((a) => a >= SENA)).toBe(false);
  });

  it("with offTurn, active players make señas while another is to act", () => {
    const m = four();
    m.rng = new Rng(1);
    m.noticeP = 1;
    m.leakQ = 0;
    expect(m.canSignalOffTurn(2)).toBe(false); // off by default
    m.offTurn = true;
    expect(m.canSignalOffTurn(0)).toBe(false); // the seat to act signals with apply
    expect(m.canSignalOffTurn(2)).toBe(true);
    m.signalFrom(2, 4);
    expect(m.toAct).toBe(0);
    expect(m.seenBy[0]).toBe(0); // seat 0 is across from seat 2
    m.signalFrom(2, 4);
    m.signalFrom(2, 4);
    expect(m.canSignalOffTurn(2)).toBe(false);
    m.apply(A.MAZO); // seat 0 leaves: no more señas from it
    m.offTurn = true;
    expect(m.canSignalOffTurn(0)).toBe(false);
    expect(m.canSignalOffTurn(2)).toBe(true); // a new turn
  });

  it("a transmission error misreads the seña as another one", () => {
    const counts = new Array(8).fill(0);
    for (let seed = 0; seed < 800; seed++) {
      const m = four();
      m.rng = new Rng(seed);
      m.noticeP = 1;
      m.leakQ = 1;
      m.errorE = 0.5;
      m.apply(SENA + 4); // tres
      expect(m.nSeen).toBe(2); // partner 2 and rival 3
      for (let k = 0; k < m.nSeen; k++) counts[m.seenSena[k]]++;
    }
    expect(counts[4] / 1600).toBeGreaterThan(0.45);
    expect(counts[4] / 1600).toBeLessThan(0.55);
    expect(counts.every((x) => x > 0)).toBe(true);
    const all = four();
    all.rng = new Rng(9);
    all.noticeP = 1;
    all.errorE = 1;
    all.apply(SENA + 4);
    expect(all.seenSena[0]).not.toBe(4);
  });

  it("plays whole random partidos to the end", () => {
    const rng = new Rng(5);
    const out: number[] = [];
    for (const players of [4, 6]) {
      for (let g = 0; g < 20; g++) {
        const p = new MesaPartido(players, 30, g % players);
        while (!p.finished) {
          const m = p.deal(rng);
          while (!m.finished) {
            const n = m.legal(out);
            m.apply(out[rng.int(n)]);
          }
          p.close();
        }
      }
    }
  });
});
