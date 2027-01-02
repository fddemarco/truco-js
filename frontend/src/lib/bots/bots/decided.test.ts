import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardId } from "../sim/cards.ts";
import { ANSWERING, isSignal, TeamTable, TeamTableMatch, NOBODY } from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import { highestTally, lost, sure } from "./decided.ts";
import { observeTeam, TeamObservation } from "./team.ts";

const [US, THEM, TIE] = [0, 1, 2];

describe("a hand already lost", () => {
  it.each([
    ["the first round decides nothing", [], US, 1, 14, false],
    ["after losing the first, a card that can't be beaten", [THEM], US, 9, 10, true],
    ["after losing the first, a tie isn't enough", [THEM], US, 10, 10, true],
    ["after winning the first, the third is left", [US], US, 1, 14, false],
    ["after a tie, losing the second", [TIE], US, 9, 10, true],
    ["after a tie, another goes on to the third", [TIE], THEM, 10, 10, false],
    ["a tie in the third, having won the first", [US, THEM], THEM, 10, 10, false],
    ["a tie in the third, having lost the first", [THEM, US], US, 10, 10, true],
    ["all ties, and the hand is ours", [TIE, TIE], US, 10, 10, false],
    ["all ties, and the hand is theirs", [TIE, TIE], THEM, 10, 10, true],
    ["a card that beats the table's", [THEM, US], THEM, 11, 10, false],
    ["nothing on the table yet", [THEM, US], THEM, 1, 0, false],
  ])("%s", (_, results, opener, ours, theirs, is) => {
    expect(lost(results, results.length, US, opener, ours, theirs)).toBe(is);
  });

  // My cards for this round and for the next, each side's best on the table, whether a rival is
  // still to play, and what they may hold.
  it.each([
    ["the highest card in the last round", [THEM, US], [14], [], 0, 0, true, [13, 12, 11], true],
    [
      "one that may tie, having lost the first",
      [THEM, US],
      [10],
      [],
      0,
      0,
      true,
      [10, 9, 8],
      false,
    ],
    ["the same, having won the first", [US, THEM], [10], [], 0, 0, true, [10, 9, 8], true],
    ["on the table, nobody left to beat it", [THEM, US], [], [], 5, 4, false, [14, 13, 12], true],
    ["on the table, a rival left", [THEM, US], [], [], 5, 4, true, [14, 13, 12], false],
    ["the two highest from the start", [], [14, 13, 1], [], 0, 0, true, [12, 11, 10], true],
    [
      "the two highest, having lost the first",
      [THEM],
      [14, 13],
      [],
      0,
      0,
      true,
      [12, 11, 10],
      true,
    ],
    ["only one of them", [THEM], [14, 1], [], 0, 0, true, [13, 12, 11], false],
    ["the highest waits for the last round", [US], [], [14], 4, 10, true, [13, 12, 11], true],
    // The ancho of swords beats one of my two cards, not both.
    [
      "the second and the third, with one to win",
      [US],
      [13, 12],
      [],
      0,
      0,
      true,
      [14, 11, 10],
      true,
    ],
    ["the same, having to win both", [THEM], [13, 12], [], 0, 0, true, [14, 11, 10], false],
  ])("is sure of the hand: %s", (_, results, now, later, ours, theirs, left, unseen, is) => {
    expect(sure(results, results.length, US, THEM, now, later, ours, theirs, left, unseen)).toBe(
      is,
    );
  });

  it("knows the best tally left, and that a tie goes to whoever is closer to the opener", () => {
    const known = new Uint8Array(40);
    expect(highestTally(known)).toBe(33);
    for (const suit of ["sword", "club", "coin", "cup"] as const) known[cardId(7, suit)] = 1;
    expect(highestTally(known)).toBe(31);
    // Seat 1 has 33 and answers the envido of seat 0, the hand, who could have 33 too.
    const hands = [
      ...[cardId(4, "coin"), cardId(5, "cup"), cardId(12, "club")],
      ...[cardId(7, "coin"), cardId(6, "coin"), cardId(4, "cup")],
      ...[cardId(4, "club"), cardId(5, "club"), cardId(12, "coin")],
      ...[cardId(4, "sword"), cardId(5, "sword"), cardId(12, "cup")],
    ];
    const answers = (opener: number, chanter: number) => {
      const m = new TeamTable().deal(hands, 4, opener, 0, 0);
      while (m.toAct !== chanter) m.apply(m.hand[m.toAct * 3]);
      m.apply(A.ENVIDO);
      return observeTeam(m, 1, new TeamObservation());
    };
    const behind = answers(0, 0);
    expect(behind.isLegal(A.NO_QUIERO)).toBe(true);
    const ahead = answers(1, 0);
    expect(ahead.m.toAct).toBe(1);
    expect(ahead.isLegal(A.NO_QUIERO)).toBe(false);
  });

  const copy = (m: TeamTable) => new TeamTable().copyFrom(m);

  /** Whether `team` wins the hand playing cards: some way of its own does (`all` false), or every
   * way of every seat (`all` true). */
  function wins(m: TeamTable, team: number, all: boolean): boolean {
    if (m.finished) return m.winner === team;
    const seat = m.toAct;
    for (let i = seat * 3; i < seat * 3 + 3; i++) {
      if (m.hand[i] < 0) continue;
      const next = copy(m);
      next.apply(m.hand[i]);
      const won = wins(next, team, all);
      if (won !== all) return won;
    }
    return all;
  }

  it.each([4, 6])(
    "%i players: takes away only bets that can't win and folds of a sure win",
    (players) => {
      const rng = new Rng(8);
      const obs = new TeamObservation();
      const legal: number[] = [];
      const seen = { lost: 0, won: 0 };
      for (let g = 0; g < 150; g++) {
        const p = new TeamTableMatch(players, 30, g % players);
        while (!p.finished) {
          const m = p.deal(rng);
          while (!m.finished) {
            const seat = m.toAct;
            const all = legal.slice(0, m.legal(legal)).filter((a) => !isSignal(a));
            observeTeam(m, seat, obs);
            const gone = all.filter((a) => !obs.isLegal(a));
            if (gone.length) {
              expect(obs.nLegal).toBeGreaterThan(0);
              if (m.envidoPending !== NOBODY && gone.includes(A.NO_QUIERO)) {
                // The envido was a sure one: it is theirs.
                const said = copy(m);
                said.apply(A.QUIERO);
                expect(said.envidoTeam).toBe(seat & 1);
                m.apply(A.QUIERO);
                continue;
              }
              const isLost = gone.some((a) => A.isTruco(a) || a === A.QUIERO);
              seen[isLost ? "lost" : "won"]++;
              const cards = copy(m);
              if (m.phase === ANSWERING && m.envidoPending === NOBODY) cards.apply(A.QUIERO);
              const only = cards.phase !== ANSWERING && !cards.finished && m.nPlayed > players;
              // Lost: no way to play the cards wins it. Won: the rivals can't always win it.
              if (only && isLost) expect(wins(cards, seat & 1, false)).toBe(false);
              if (only && !isLost) expect(wins(cards, 1 - (seat & 1), true)).toBe(false);
            }
            const moves = all.filter((a) => a < A.DECK);
            m.apply(moves[rng.int(moves.length)]);
          }
          p.close();
        }
      }
      expect(seen.lost).toBeGreaterThan(0);
      expect(seen.won).toBeGreaterThan(20);
    },
  );
});
