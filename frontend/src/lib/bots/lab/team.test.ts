// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildTeam, observeTeam, TeamObservation } from "../bots/team.ts";
import { MesaPartido, SENA } from "../sim/mesa.ts";
import { Rng } from "../sim/rng.ts";
import { evaluateTeam, playUnit, resolveTeam, TEAM_BOTS, teamElo } from "./team.ts";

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
      for (const name of Object.keys(TEAM_BOTS)) {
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
});
