// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  buildTeam,
  CODES,
  cliqueLayer,
  layerNames,
  liveLayer,
  oracleLayer,
  signalLayer,
  observeTeam,
  TeamObservation,
  type TeamBot,
} from "../bots/team.ts";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { sampleWorld } from "../bots/planner.ts";
import { TeamTable, TeamTableMatch, SIGNAL } from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import {
  buildLineup,
  evaluateTeam,
  playMatch,
  playUnit,
  resolveTeam,
  signalSweep,
  TABLE,
  TEAM_BOTS,
  teamElo,
} from "./team.ts";

describe("team bots", () => {
  it("see their own cards, the cards played and only the signals they noticed", () => {
    const p = new TeamTableMatch(4);
    const m = p.deal(new Rng(1));
    m.noticeP = 1;
    m.leakQ = 1;
    m.rng = new Rng(2);
    const first = m.toAct;
    m.apply(SIGNAL); // everyone across the table notices it
    const out: number[] = [];
    m.cardsOf(first, out);
    m.apply(out[0]);
    const obs = new TeamObservation();
    for (let seat = 0; seat < 4; seat++) {
      observeTeam(m, seat, obs);
      for (let s = 0; s < 4; s++) {
        const hidden = Array.from(obs.m.hand.slice(s * 3, s * 3 + 3)).every((c) => c === -1);
        expect(hidden).toBe(s !== seat);
      }
      if (seat !== first) expect(obs.m.dealt[first * 3]).toBe(out[0]);
      const across = seat >> 1 !== first >> 1;
      expect(obs.nSeen).toBe(across ? 1 : 0);
      expect(obs.m.nSeen).toBe(0);
    }
  });

  it("only play legal moves, in both formats", () => {
    for (const players of [4, 6]) {
      const composed = ["team-random", "local-sheriff"].flatMap((core) =>
        layerNames().map((layer) => `${core}@${layer}`),
      );
      for (const name of [...Object.keys(TEAM_BOTS), ...composed]) {
        const bot = buildTeam(resolveTeam(name));
        const rng = new Rng(3);
        const p = new TeamTableMatch(players);
        const obs = new TeamObservation();
        for (let k = 0; k < 20 && !p.finished; k++) {
          const m = p.deal(rng);
          while (!m.finished) {
            const a = bot.act(observeTeam(m, m.toAct, obs), rng);
            expect(obs.isLegal(a)).toBe(true);
            m.apply(a);
          }
          p.close();
        }
      }
    }
  });

  it("play duplicate units the same way every time, and a bot breaks even with itself", () => {
    const a = buildTeam(resolveTeam("partner"));
    const b = buildTeam(resolveTeam("local-tidy"));
    expect(playUnit(a, b, 4, 7, 3)).toBe(playUnit(a, b, 4, 7, 3));
    const r = evaluateTeam(
      resolveTeam("partner"),
      resolveTeam("partner"),
      [resolveTeam("team-random")],
      4,
      20,
      1,
    );
    expect(r.pool.diff).toBe(0);
  });

  it("rate team bots with random at 1000", () => {
    const md = teamElo(["team-random", "partner"], 4, 20, 1);
    expect(md).toMatch(/\| team-random \| 1000 \|/);
  });

  it("seat a lineup's bots in their own seats", () => {
    const seen: Set<number>[] = [new Set(), new Set(), new Set()];
    const spy = (k: number, inner: TeamBot): TeamBot => ({
      name: `spy${k}`,
      act(obs, rng) {
        seen[k].add(obs.seat);
        return inner.act(obs, rng);
      },
    });
    const [a, b] = buildLineup("local-sheriff+team-random");
    const rival = buildLineup("partner");
    playMatch([[spy(0, a), spy(1, b)], rival], 4, 1, 0, 0);
    expect([...seen[0]]).toEqual([0]);
    expect([...seen[1]]).toEqual([2]);
    const [x, y, z] = buildLineup("partner+local-tidy+team-random");
    seen.forEach((s) => s.clear());
    playMatch([rival, [spy(0, x), spy(1, y), spy(2, z)]], 6, 1, 0, 0);
    expect(seen.map((s) => [...s])).toEqual([[1], [3], [5]]);
  });

  it("names a core with a signal layer, and partner is the local core with the partner layer", () => {
    expect(resolveTeam("local-sheriff@lean").params).toMatchObject({ layer: "lean" });
    const a = buildTeam(resolveTeam("partner"));
    const b = buildTeam(resolveTeam("local@partner"));
    expect(playUnit(a, buildTeam(resolveTeam("team-random")), 4, 5, 1)).toBe(
      playUnit(b, buildTeam(resolveTeam("team-random")), 4, 5, 1),
    );
  });

  // A fixed 2 v 2 hand: seat 0 is the hand.
  const dealt = (hands: number[][]): TeamTable => {
    const p = new TeamTableMatch(4, 30, 3);
    const m = p.deal(null, hands.flat());
    m.rng = new Rng(1);
    m.noticeP = 1;
    m.leakQ = 1;
    return m;
  };
  const act = (name: string, m: TeamTable): number =>
    buildTeam(resolveTeam(name)).act(observeTeam(m, m.toAct, new TeamObservation()), new Rng(4));

  it("any core signals through the partner layer; the alone layer never signals", () => {
    const hands = [
      [c(1, "sword"), c(4, "coin"), c(5, "coin")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(7, "coin"), c(4, "club"), c(5, "club")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ];
    expect(act("team-random@partner", dealt(hands))).toBe(SIGNAL); // ancho de espadas
    expect(act("local-sheriff@partner", dealt(hands))).toBe(SIGNAL);
    expect(act("local-sheriff@alone", dealt(hands))).toBeLessThan(SIGNAL);
  });

  it("a liar shows a top card it doesn't hold; lean plays low under a partner's shown card", () => {
    const weak = [
      [c(4, "coin"), c(5, "cup"), c(6, "club")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(1, "sword"), c(4, "club"), c(5, "club")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ];
    let lies = 0;
    for (let seed = 0; seed < 40; seed++) {
      const m = dealt(weak);
      const a = buildTeam(resolveTeam("local-sheriff@liar")).act(
        observeTeam(m, 0, new TeamObservation()),
        new Rng(seed),
      );
      if (a >= SIGNAL && a < SIGNAL + 4) lies++;
    }
    expect(lies).toBeGreaterThan(8); // half the time
    expect(lies).toBeLessThan(32);
    // Round 0: seat 2 (seat 0's partner, across the table) shows the ancho of swords and
    // keeps it; seat 0 wins the round and leads the next with the partner still to play.
    const m = dealt([
      [c(3, "coin"), c(2, "cup"), c(4, "club")],
      [c(6, "cup"), c(5, "cup"), c(4, "cup")],
      [c(1, "sword"), c(4, "coin"), c(5, "club")],
      [c(7, "club"), c(6, "coin"), c(12, "cup")],
    ]);
    for (const a of [c(3, "coin"), c(4, "cup"), SIGNAL, c(4, "coin"), c(6, "coin")]) m.apply(a);
    expect(m.toAct).toBe(0);
    const obs = observeTeam(m, 0, new TeamObservation());
    expect(signalLayer({ lean: 1 }).card(obs)).toBe(c(4, "club")); // my lowest
    expect(signalLayer({ lean: 0 }).card(obs)).toBe(-1); // left to the core
    expect(signalLayer({ lean: 1, read: 0 }).beliefs(obs).best).toBeLessThan(14);
    expect(signalLayer({ lean: 1 }).beliefs(obs).best).toBe(14);
  });

  it("speaks a private code: partners decode it, spies read the official meaning", () => {
    for (const code of CODES.slice(1)) {
      const c = code!;
      expect([...c.encode].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      c.encode.forEach((face, meaning) => expect(c.decode[face]).toBe(meaning));
    }
    // Seat 0 holds the ancho of swords; the trickster shows it with the false ancho's face.
    const strong = [
      [c(1, "sword"), c(4, "coin"), c(5, "coin")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(7, "coin"), c(4, "club"), c(5, "club")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ];
    let m = dealt(strong);
    const face = act("local-sheriff@trickster", m);
    expect(face).toBe(SIGNAL + 6);
    m.apply(face);
    const partner = observeTeam(m, 2, new TeamObservation());
    const rival = observeTeam(m, 3, new TeamObservation());
    expect(partner.shownRank(0, CODES[2])).toBe(14);
    expect(rival.shownRank(0)).toBe(8); // the spy sees a false ancho
    // A weak hand: the spy sees the ancho of swords, the partner reads "nothing".
    m = dealt([
      [c(4, "coin"), c(5, "cup"), c(6, "club")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(1, "sword"), c(4, "club"), c(5, "club")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ]);
    m.apply(act("local-sheriff@trickster", m));
    expect(observeTeam(m, 3, new TeamObservation()).shownRank(0)).toBe(14);
    expect(observeTeam(m, 2, new TeamObservation()).shownRank(0, CODES[2])).toBe(0);
  });

  it("the clique oracle sees its partners' cards, never the rivals'", () => {
    const m = dealt([
      [c(4, "coin"), c(5, "cup"), c(6, "club")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(1, "sword"), c(7, "sword"), c(5, "sword")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ]);
    const obs = observeTeam(m, 0, new TeamObservation());
    expect([...obs.mateHand.slice(6, 9)]).toEqual([c(1, "sword"), c(7, "sword"), c(5, "sword")]);
    expect([...obs.mateHand.slice(3, 6)]).toEqual([-1, -1, -1]); // a rival
    expect([...obs.mateHand.slice(9, 12)]).toEqual([-1, -1, -1]);
    const b = oracleLayer({}).beliefs(obs);
    expect(b.best).toBe(14); // the partner's ancho of swords
    expect(b.tally).toBe(32); // the partner's 7 + 5 of swords
    expect(oracleLayer({}).send(obs, new Rng(1))).toBe(-1); // nothing to leak
  });

  it("the clique says its best card and tally in code, and partners read it", () => {
    const m = dealt([
      [c(1, "sword"), c(7, "sword"), c(5, "sword")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(4, "coin"), c(5, "cup"), c(6, "club")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ]);
    const signal = cliqueLayer({}).send(observeTeam(m, 0, new TeamObservation()), new Rng(1));
    expect(signal).toBe(SIGNAL + 7 - (0 * 2 + 1)); // class 0 (13-14), tally 28+, reversed face
    m.apply(signal);
    const partner = observeTeam(m, 2, new TeamObservation());
    const b = cliqueLayer({}).beliefs(partner);
    expect(b.best).toBe(13); // the class's lower bound
    expect(b.tally).toBe(30);
    // Once per round.
    expect(cliqueLayer({}).send(observeTeam(m, 0, new TeamObservation()), new Rng(1))).toBe(-1);
  });

  it("a -table core pays a truco with its team's card on the table, not only with its hand", () => {
    // Seat 1's three wins the second round so far; seat 0, last to play it, can't beat it and
    // sings truco. Seat 1 has only a four left.
    const m = dealt([
      [c(5, "coin"), c(6, "coin"), c(4, "coin")],
      [c(2, "cup"), c(3, "cup"), c(4, "cup")],
      [c(5, "club"), c(6, "club"), c(12, "club")],
      [c(5, "cup"), c(6, "cup"), c(12, "cup")],
    ]);
    for (const [n, suit] of [
      [5, "coin"],
      [2, "cup"],
      [5, "club"],
      [5, "cup"],
      [3, "cup"],
      [6, "club"],
      [6, "cup"],
    ] as const)
      m.apply(c(n, suit));
    expect(m.toAct).toBe(0);
    m.apply(A.TRUCO);
    const answer = (name: string) =>
      buildTeam(resolveTeam(name)).act(observeTeam(m, m.toAct, new TeamObservation()), new Rng(1));
    expect(m.toAct).toBe(1);
    expect(answer("local-tidy@alone")).toBe(A.NO_QUIERO);
    expect(answer("local-tidy-table@alone")).toBe(A.QUIERO);
  });

  it("live signals: a partner who plays later shows its card off turn, at its official meaning", () => {
    const m = dealt([
      [c(4, "coin"), c(5, "cup"), c(6, "club")],
      [c(3, "cup"), c(6, "cup"), c(4, "cup")],
      [c(1, "sword"), c(7, "sword"), c(5, "sword")],
      [c(1, "club"), c(6, "coin"), c(12, "cup")],
    ]);
    m.offTurn = true;
    const live = buildTeam(resolveTeam("local-sheriff@live"));
    const off = observeTeam(m, 2, new TeamObservation());
    expect(off.nLegal).toBe(8); // only signals, off turn
    const s1 = live.signal!(off, new Rng(1));
    expect(s1).toBe(SIGNAL); // the ancho of swords, as itself
    m.signalFrom(2, s1 - SIGNAL);
    const s2 = live.signal!(observeTeam(m, 2, new TeamObservation()), new Rng(1));
    expect(s2).toBe(SIGNAL + 7); // good envido (33)
    m.signalFrom(2, s2 - SIGNAL);
    expect(live.signal!(observeTeam(m, 2, new TeamObservation()), new Rng(1))).toBe(-1);
    // Seat 0, the hand, now knows its partner holds the ancho of swords.
    const b = liveLayer({}).beliefs(observeTeam(m, 0, new TeamObservation()));
    expect(b.best).toBe(14);
    expect(b.tally).toBe(30);
  });

  it("plays matches with off-turn signals", () => {
    TABLE.offTurn = true;
    try {
      const a = buildLineup("local-sheriff@live");
      const b = buildLineup("local-sheriff@partner");
      for (const players of [4, 6]) {
        const r = playMatch([a, b], players, 3, 0, 0);
        expect(r.winner === 0 || r.winner === 1).toBe(true);
      }
    } finally {
      TABLE.offTurn = false;
    }
  });

  it("the joint planner samples worlds that keep the team's cards and deal every card once", () => {
    const p = new TeamTableMatch(6);
    const m = p.deal(new Rng(4));
    const out: number[] = [];
    m.cardsOf(m.toAct, out);
    m.apply(out[0]);
    const seat = m.toAct;
    const obs = observeTeam(m, seat, new TeamObservation());
    const world = sampleWorld(obs, new Rng(5), new TeamTable());
    const seen = new Set<number>();
    for (let s = 0; s < 6; s++) {
      for (let i = s * 3; i < s * 3 + 3; i++) seen.add(world.dealt[i]);
      if ((s & 1) === (seat & 1))
        expect([...world.dealt.slice(s * 3, s * 3 + 3)].sort()).toEqual(
          [...m.dealt.slice(s * 3, s * 3 + 3)].sort(),
        );
    }
    expect(seen.size).toBe(18);
    expect(seen.has(-1)).toBe(false);
  });

  it("the joint planner plays legal moves and beats playing alone", () => {
    const a = buildTeam(resolveTeam("planner:samples=4"));
    const r = evaluateTeam(
      resolveTeam("planner:samples=4"),
      resolveTeam("local-sheriff@alone"),
      [resolveTeam("local-sheriff@alone")],
      4,
      40,
      1,
    );
    expect(r.pool.cand).toBeGreaterThan(0.5);
    expect(a.name).toBe("planner:samples=4");
  });

  it("sweeps transmission error by leak and restores the table", () => {
    const md = signalSweep(
      [{ cand: "partner", base: "partner-mute", opp: "partner" }],
      [0, 1],
      4,
      4,
      1,
    );
    expect(md).toMatch(/\| e \\ q \| 0% \| 100% \|/);
    expect(TABLE).toEqual({
      noticeP: 0.8,
      leakQ: 0.15,
      errorE: 0,
      signalsPerTurn: 3,
      offTurn: false,
    });
  });
});
