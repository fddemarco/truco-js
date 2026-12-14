// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  buildTeam,
  LAYERS,
  senaLayer,
  observeTeam,
  TeamObservation,
  type TeamBot,
} from "../bots/team.ts";
import { cardId as c } from "../sim/cards.ts";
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
        Object.keys(LAYERS).map((layer) => `${core}@${layer}`),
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

  it("sweeps transmission error by leak and restores the table", () => {
    const md = senaSweep([{ cand: "socio", base: "socio-mute", opp: "socio" }], [0, 1], 4, 4, 1);
    expect(md).toMatch(/\| e \\ q \| 0% \| 100% \|/);
    expect(TABLE).toEqual({ noticeP: 0.8, leakQ: 0.15, errorE: 0 });
  });
});
