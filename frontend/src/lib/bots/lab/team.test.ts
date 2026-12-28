// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  buildTeam,
  CODES,
  cliqueLayer,
  layerNames,
  liveLayer,
  oracleLayer,
  senaLayer,
  observeTeam,
  TeamObservation,
  type TeamBot,
} from "../bots/team.ts";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { sampleWorld } from "../bots/planner.ts";
import { Mesa, MesaPartido, SENA } from "../sim/mesa.ts";
import { Rng } from "../sim/rng.ts";
import {
  buildLineup,
  evaluateTeam,
  playPartido,
  playUnit,
  resolveTeam,
  senaSweep,
  TABLE,
  TEAM_BOTS,
  teamElo,
} from "./team.ts";

describe("team bots", () => {
  it("see their own cards, the cards played and only the señas they noticed", () => {
    const p = new MesaPartido(4);
    const m = p.deal(new Rng(1));
    m.noticeP = 1;
    m.leakQ = 1;
    m.rng = new Rng(2);
    const first = m.toAct;
    m.apply(SENA); // everyone across the table notices it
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
        const p = new MesaPartido(players);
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
    const a = buildTeam(resolveTeam("socio"));
    const b = buildTeam(resolveTeam("local-prolijo"));
    expect(playUnit(a, b, 4, 7, 3)).toBe(playUnit(a, b, 4, 7, 3));
    const r = evaluateTeam(
      resolveTeam("socio"),
      resolveTeam("socio"),
      [resolveTeam("team-random")],
      4,
      20,
      1,
    );
    expect(r.pool.diff).toBe(0);
  });

  it("rate team bots with random at 1000", () => {
    const md = teamElo(["team-random", "socio"], 4, 20, 1);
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
    const rival = buildLineup("socio");
    playPartido([[spy(0, a), spy(1, b)], rival], 4, 1, 0, 0);
    expect([...seen[0]]).toEqual([0]);
    expect([...seen[1]]).toEqual([2]);
    const [x, y, z] = buildLineup("socio+local-prolijo+team-random");
    seen.forEach((s) => s.clear());
    playPartido([rival, [spy(0, x), spy(1, y), spy(2, z)]], 6, 1, 0, 0);
    expect(seen.map((s) => [...s])).toEqual([[1], [3], [5]]);
  });

  it("names a core with a seña layer, and socio is the local core with the socio layer", () => {
    expect(resolveTeam("local-sheriff@lean").params).toMatchObject({ layer: "lean" });
    const a = buildTeam(resolveTeam("socio"));
    const b = buildTeam(resolveTeam("local@socio"));
    expect(playUnit(a, buildTeam(resolveTeam("team-random")), 4, 5, 1)).toBe(
      playUnit(b, buildTeam(resolveTeam("team-random")), 4, 5, 1),
    );
  });

  // A fixed 2 v 2 mano: seat 0 is the mano.
  const mano = (hands: number[][]): Mesa => {
    const p = new MesaPartido(4, 30, 3);
    const m = p.deal(null, hands.flat());
    m.rng = new Rng(1);
    m.noticeP = 1;
    m.leakQ = 1;
    return m;
  };
  const act = (name: string, m: Mesa): number =>
    buildTeam(resolveTeam(name)).act(observeTeam(m, m.toAct, new TeamObservation()), new Rng(4));

  it("any core signals through the socio layer; the alone layer never signals", () => {
    const hands = [
      [c(1, "espada"), c(4, "oro"), c(5, "oro")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(7, "oro"), c(4, "basto"), c(5, "basto")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ];
    expect(act("team-random@socio", mano(hands))).toBe(SENA); // ancho de espadas
    expect(act("local-sheriff@socio", mano(hands))).toBe(SENA);
    expect(act("local-sheriff@alone", mano(hands))).toBeLessThan(SENA);
  });

  it("a liar shows a brava it doesn't hold; lean plays low under a partner's shown card", () => {
    const weak = [
      [c(4, "oro"), c(5, "copa"), c(6, "basto")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(1, "espada"), c(4, "basto"), c(5, "basto")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ];
    let lies = 0;
    for (let seed = 0; seed < 40; seed++) {
      const m = mano(weak);
      const a = buildTeam(resolveTeam("local-sheriff@liar")).act(
        observeTeam(m, 0, new TeamObservation()),
        new Rng(seed),
      );
      if (a >= SENA && a < SENA + 4) lies++;
    }
    expect(lies).toBeGreaterThan(8); // half the time
    expect(lies).toBeLessThan(32);
    // Ronda 0: seat 2 (seat 0's partner, across the table) shows the ancho de espadas and
    // keeps it; seat 0 wins the ronda and leads the next with the partner still to play.
    const m = mano([
      [c(3, "oro"), c(2, "copa"), c(4, "basto")],
      [c(6, "copa"), c(5, "copa"), c(4, "copa")],
      [c(1, "espada"), c(4, "oro"), c(5, "basto")],
      [c(7, "basto"), c(6, "oro"), c(12, "copa")],
    ]);
    for (const a of [c(3, "oro"), c(4, "copa"), SENA, c(4, "oro"), c(6, "oro")]) m.apply(a);
    expect(m.toAct).toBe(0);
    const obs = observeTeam(m, 0, new TeamObservation());
    expect(senaLayer({ lean: 1 }).card(obs)).toBe(c(4, "basto")); // my lowest
    expect(senaLayer({ lean: 0 }).card(obs)).toBe(-1); // left to the core
    expect(senaLayer({ lean: 1, read: 0 }).beliefs(obs).best).toBeLessThan(14);
    expect(senaLayer({ lean: 1 }).beliefs(obs).best).toBe(14);
  });

  it("speaks a private code: partners decode it, spies read the official meaning", () => {
    for (const code of CODES.slice(1)) {
      const c = code!;
      expect([...c.encode].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      c.encode.forEach((face, meaning) => expect(c.decode[face]).toBe(meaning));
    }
    // Seat 0 holds the ancho de espadas; the trickster shows it with the ancho falso's face.
    const strong = [
      [c(1, "espada"), c(4, "oro"), c(5, "oro")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(7, "oro"), c(4, "basto"), c(5, "basto")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ];
    let m = mano(strong);
    const face = act("local-sheriff@trickster", m);
    expect(face).toBe(SENA + 6);
    m.apply(face);
    const partner = observeTeam(m, 2, new TeamObservation());
    const rival = observeTeam(m, 3, new TeamObservation());
    expect(partner.shownRank(0, CODES[2])).toBe(14);
    expect(rival.shownRank(0)).toBe(8); // the spy sees an ancho falso
    // A weak hand: the spy sees the ancho de espadas, the partner reads "nothing".
    m = mano([
      [c(4, "oro"), c(5, "copa"), c(6, "basto")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(1, "espada"), c(4, "basto"), c(5, "basto")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ]);
    m.apply(act("local-sheriff@trickster", m));
    expect(observeTeam(m, 3, new TeamObservation()).shownRank(0)).toBe(14);
    expect(observeTeam(m, 2, new TeamObservation()).shownRank(0, CODES[2])).toBe(0);
  });

  it("the clique oracle sees its partners' cards, never the rivals'", () => {
    const m = mano([
      [c(4, "oro"), c(5, "copa"), c(6, "basto")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(1, "espada"), c(7, "espada"), c(5, "espada")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ]);
    const obs = observeTeam(m, 0, new TeamObservation());
    expect([...obs.mateHand.slice(6, 9)]).toEqual([c(1, "espada"), c(7, "espada"), c(5, "espada")]);
    expect([...obs.mateHand.slice(3, 6)]).toEqual([-1, -1, -1]); // a rival
    expect([...obs.mateHand.slice(9, 12)]).toEqual([-1, -1, -1]);
    const b = oracleLayer({}).beliefs(obs);
    expect(b.best).toBe(14); // the partner's ancho de espadas
    expect(b.tanto).toBe(32); // the partner's 7 + 5 de espadas
    expect(oracleLayer({}).send(obs, new Rng(1))).toBe(-1); // nothing to leak
  });

  it("the clique says its best card and tanto in code, and partners read it", () => {
    const m = mano([
      [c(1, "espada"), c(7, "espada"), c(5, "espada")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(4, "oro"), c(5, "copa"), c(6, "basto")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ]);
    const sena = cliqueLayer({}).send(observeTeam(m, 0, new TeamObservation()), new Rng(1));
    expect(sena).toBe(SENA + 7 - (0 * 2 + 1)); // class 0 (13-14), tanto 28+, reversed face
    m.apply(sena);
    const partner = observeTeam(m, 2, new TeamObservation());
    const b = cliqueLayer({}).beliefs(partner);
    expect(b.best).toBe(13); // the class's lower bound
    expect(b.tanto).toBe(30);
    // Once per ronda.
    expect(cliqueLayer({}).send(observeTeam(m, 0, new TeamObservation()), new Rng(1))).toBe(-1);
  });

  it("a -table core pays a truco with its team's card on the table, not only with its hand", () => {
    // Seat 1's three wins the second ronda so far; seat 0, last to play it, can't beat it and
    // sings truco. Seat 1 has only a four left.
    const m = mano([
      [c(5, "oro"), c(6, "oro"), c(4, "oro")],
      [c(2, "copa"), c(3, "copa"), c(4, "copa")],
      [c(5, "basto"), c(6, "basto"), c(12, "basto")],
      [c(5, "copa"), c(6, "copa"), c(12, "copa")],
    ]);
    for (const [n, suit] of [
      [5, "oro"],
      [2, "copa"],
      [5, "basto"],
      [5, "copa"],
      [3, "copa"],
      [6, "basto"],
      [6, "copa"],
    ] as const)
      m.apply(c(n, suit));
    expect(m.toAct).toBe(0);
    m.apply(A.TRUCO);
    const answer = (name: string) =>
      buildTeam(resolveTeam(name)).act(observeTeam(m, m.toAct, new TeamObservation()), new Rng(1));
    expect(m.toAct).toBe(1);
    expect(answer("local-prolijo@alone")).toBe(A.NO_QUIERO);
    expect(answer("local-prolijo-table@alone")).toBe(A.QUIERO);
  });

  it("live señas: a partner who plays later shows its card off turn, at its official meaning", () => {
    const m = mano([
      [c(4, "oro"), c(5, "copa"), c(6, "basto")],
      [c(3, "copa"), c(6, "copa"), c(4, "copa")],
      [c(1, "espada"), c(7, "espada"), c(5, "espada")],
      [c(1, "basto"), c(6, "oro"), c(12, "copa")],
    ]);
    m.offTurn = true;
    const live = buildTeam(resolveTeam("local-sheriff@live"));
    const off = observeTeam(m, 2, new TeamObservation());
    expect(off.nLegal).toBe(8); // only señas, off turn
    const s1 = live.signal!(off, new Rng(1));
    expect(s1).toBe(SENA); // the ancho de espadas, as itself
    m.signalFrom(2, s1 - SENA);
    const s2 = live.signal!(observeTeam(m, 2, new TeamObservation()), new Rng(1));
    expect(s2).toBe(SENA + 7); // buen envido (33)
    m.signalFrom(2, s2 - SENA);
    expect(live.signal!(observeTeam(m, 2, new TeamObservation()), new Rng(1))).toBe(-1);
    // Seat 0, the mano, now knows its partner holds the ancho de espadas.
    const b = liveLayer({}).beliefs(observeTeam(m, 0, new TeamObservation()));
    expect(b.best).toBe(14);
    expect(b.tanto).toBe(30);
  });

  it("plays partidos with off-turn señas", () => {
    TABLE.offTurn = true;
    try {
      const a = buildLineup("local-sheriff@live");
      const b = buildLineup("local-sheriff@socio");
      for (const players of [4, 6]) {
        const r = playPartido([a, b], players, 3, 0, 0);
        expect(r.winner === 0 || r.winner === 1).toBe(true);
      }
    } finally {
      TABLE.offTurn = false;
    }
  });

  it("the joint planner samples worlds that keep the team's cards and deal every card once", () => {
    const p = new MesaPartido(6);
    const m = p.deal(new Rng(4));
    const out: number[] = [];
    m.cardsOf(m.toAct, out);
    m.apply(out[0]);
    const seat = m.toAct;
    const obs = observeTeam(m, seat, new TeamObservation());
    const world = sampleWorld(obs, new Rng(5), new Mesa());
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
    const md = senaSweep([{ cand: "socio", base: "socio-mute", opp: "socio" }], [0, 1], 4, 4, 1);
    expect(md).toMatch(/\| e \\ q \| 0% \| 100% \|/);
    expect(TABLE).toEqual({
      noticeP: 0.8,
      leakQ: 0.15,
      errorE: 0,
      senasPerTurn: 3,
      offTurn: false,
    });
  });
});
