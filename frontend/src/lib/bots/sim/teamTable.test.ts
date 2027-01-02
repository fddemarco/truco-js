// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "./actions.ts";
import { cardId as c } from "./cards.ts";
import { TeamTable, TeamTableMatch, TEAM_FOLD, SIGNAL, TIE, FINISHED } from "./teamTable.ts";
import { Rng } from "./rng.ts";
import pairs from "./golden/pairs.jsonl?raw";
import fullTable from "./golden/full_table.jsonl?raw";

type Step = [seat: number, action: number, legal: number[], points: number[], seen?: number[]];
type Golden = {
  seed: number;
  target: number;
  hands: { dealer: number; cards: number[][]; steps: Step[]; score: number[] }[];
  winner: number;
};

const parse = (raw: string): Golden[] =>
  raw
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));

const legalOf = (m: TeamTable): number[] => {
  const out: number[] = [];
  const n = m.legal(out);
  return out.slice(0, n).sort((a, b) => a - b);
};

describe.each([
  ["pairs", 4, parse(pairs)],
  ["full_table", 6, parse(fullTable)],
] as const)("parity with the Python engine: %s", (_, players, games) => {
  it.each(games.map((g) => [g.seed, g] as const))("match %i", (_, g) => {
    const p = new TeamTableMatch(players, g.target, g.hands[0].dealer);
    for (const [k, record] of g.hands.entries()) {
      expect(p.dealer, `hand ${k} dealer`).toBe(record.dealer);
      const m = p.deal(null, record.cards.flat());
      for (const [i, [seat, action, legal, points, seen]] of record.steps.entries()) {
        const where = `hand ${k} step ${i}`;
        expect(m.toAct, where).toBe(seat);
        expect(legalOf(m), where).toEqual(legal);
        if (seen) m.forceSeen = seen.reduce((mask, s) => mask | (1 << s), 0);
        m.apply(action);
        expect([...m.points], where).toEqual(points);
      }
      expect(m.finished, `hand ${k} finished`).toBe(true);
      p.close();
      expect([...p.score], `hand ${k} score`).toEqual(record.score);
    }
    expect(p.winner).toBe(g.winner);
  });
});

function teamTable(hands: number[][], record = 0): TeamTable {
  return new TeamTable().deal(hands.flat(), hands.length, record, 0, 0);
}

describe("a full table hand with partners (strict)", () => {
  const four = () =>
    teamTable([
      [c(1, "sword"), c(4, "coin"), c(5, "coin")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(7, "coin"), c(4, "club"), c(5, "club")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ]);

  it("one player folding is not the team's answer (8.5)", () => {
    const m = four();
    m.apply(A.DECK); // seat 0 leaves; seat 2 plays on for team 0
    expect(m.isActive(0)).toBe(false);
    expect(m.finished).toBe(false);
    expect(m.toAct).toBe(1);
  });

  it("team fold takes the whole team out", () => {
    const m = four();
    m.apply(TEAM_FOLD);
    expect(m.phase).toBe(FINISHED);
    expect(m.winner).toBe(1);
    expect([...m.points]).toEqual([0, 1]);
  });

  it("the first rival after the chanter answers (10.1)", () => {
    const m = four();
    m.apply(c(1, "sword"));
    m.apply(A.TRUCO); // seat 1 sings
    expect(m.toAct).toBe(2);
  });

  it("rivals tied on the top card make a tie (7.3)", () => {
    const m = teamTable([
      [c(3, "coin"), c(4, "coin"), c(5, "coin")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(4, "sword"), c(4, "club"), c(5, "club")],
      [c(5, "sword"), c(6, "coin"), c(12, "cup")],
    ]);
    for (const card of [c(3, "coin"), c(3, "cup"), c(4, "sword"), c(5, "sword")]) m.apply(card);
    expect(m.results[0]).toBe(TIE);
    expect(m.toAct).toBe(0); // after a tie the hand starts (7.6)
  });

  it("a signal reaches only faces across the table, signalsPerTurn a turn (14.4)", () => {
    const m = four();
    m.rng = new Rng(1);
    m.noticeP = 1;
    m.leakQ = 0;
    m.apply(SIGNAL); // seat 0 (side 0: seats 0-1); across: 2 (partner) and 3 (rival)
    expect(m.nSeen).toBe(1);
    expect(m.seenBy[0]).toBe(2);
    expect(m.toAct).toBe(0);
    m.apply(SIGNAL + 1);
    m.apply(SIGNAL + 2);
    expect(legalOf(m).some((a) => a >= SIGNAL)).toBe(false); // 3 by default
    m.apply(c(1, "sword"));
    expect(legalOf(m).some((a) => a >= SIGNAL)).toBe(true); // a new turn
    const one = four();
    one.rng = new Rng(1);
    one.signalsPerTurn = 1;
    one.apply(SIGNAL);
    expect(legalOf(one).some((a) => a >= SIGNAL)).toBe(false);
  });

  it("with offTurn, active players make signals while another is to act", () => {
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
    m.apply(A.DECK); // seat 0 leaves: no more signals from it
    m.offTurn = true;
    expect(m.canSignalOffTurn(0)).toBe(false);
    expect(m.canSignalOffTurn(2)).toBe(true); // a new turn
  });

  it("a transmission error misreads the signal as another one", () => {
    const counts = new Array(8).fill(0);
    for (let seed = 0; seed < 800; seed++) {
      const m = four();
      m.rng = new Rng(seed);
      m.noticeP = 1;
      m.leakQ = 1;
      m.errorE = 0.5;
      m.apply(SIGNAL + 4); // three
      expect(m.nSeen).toBe(2); // partner 2 and rival 3
      for (let k = 0; k < m.nSeen; k++) counts[m.seenSignal[k]]++;
    }
    expect(counts[4] / 1600).toBeGreaterThan(0.45);
    expect(counts[4] / 1600).toBeLessThan(0.55);
    expect(counts.every((x) => x > 0)).toBe(true);
    const all = four();
    all.rng = new Rng(9);
    all.noticeP = 1;
    all.errorE = 1;
    all.apply(SIGNAL + 4);
    expect(all.seenSignal[0]).not.toBe(4);
  });

  it("plays whole random matches to the end", () => {
    const rng = new Rng(5);
    const out: number[] = [];
    for (const players of [4, 6]) {
      for (let g = 0; g < 20; g++) {
        const p = new TeamTableMatch(players, 30, g % players);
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
