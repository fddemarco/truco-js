// @vitest-environment node
import { describe, expect, it } from "vitest";
import { build, Observation, observe } from "./bots/index.ts";
import { Duel } from "./sim/duel.ts";
import { Partido } from "./sim/partido.ts";
import { Rng } from "./sim/rng.ts";
import { observeTeam, TeamObservation } from "./bots/team.ts";
import { isSena, Mesa, MesaPartido } from "./sim/mesa.ts";
import { decide, decideTeam, duelState, rebuild, rebuildMesa } from "./host.ts";
import { buildTeamBot, teamKey } from "./teams.ts";
import { CHAMPION, ratedBot, ROSTER } from "./roster.ts";
import type { BotState } from "$lib/api/client";

/** What the server sends a bot's seat, from a sim duel at the deal and its moves. */
function stateOf(start: Duel, d: Duel, seat: number): BotState {
  const legal: number[] = [];
  const n = d.legal(legal);
  return {
    seat,
    version: 1,
    target: d.target,
    to_act: d.toAct,
    finished: false,
    mano: d.mano,
    score: [start.scores[0], start.scores[1]],
    hand: Array.from(start.dealt.slice(seat * 3, seat * 3 + 3)),
    moves: Array.from(d.log.slice(0, d.logLen), (x) => [x >> 6, x & 63]),
    points: [d.points[0], d.points[1]],
    said: [d.said[0], d.said[1]],
    legal: legal.slice(0, n).sort((a, b) => a - b),
    players: 2,
    seen: [],
    duel: [],
    falta: 0,
    flor: false,
    mates: {},
    next: null,
  };
}

/** What the server sends a team bot's seat: its own señas among the moves, the rest apart. */
function teamStateOf(start: Mesa, m: Mesa, seat: number): BotState {
  const legal: number[] = [];
  const n = m.legal(legal);
  const moves = Array.from(m.log.slice(0, m.logLen), (x) => [x >> 6, x & 63]).filter(
    ([s, a]) => s === seat || !isSena(a),
  );
  const seen: number[][] = [];
  for (let k = 0; k < m.nSeen; k++)
    if (m.seenBy[k] === seat) seen.push([m.seenSeat[k], m.seenSena[k], m.seenRonda[k]]);
  return {
    seat,
    version: 1,
    target: m.target,
    to_act: m.toAct,
    finished: false,
    mano: m.mano,
    score: [start.scores[0], start.scores[1]],
    hand: Array.from(start.dealt.slice(seat * 3, seat * 3 + 3)),
    moves,
    points: [m.points[0], m.points[1]],
    said: Array.from(m.said.slice(0, m.players)),
    legal: legal.slice(0, n).sort((a, b) => a - b),
    players: m.players,
    seen,
    duel: [],
    falta: 0,
    flor: false,
    mates: {},
    next: null,
  };
}

describe("host bots", () => {
  it("rebuild every decision of random partidos the way the seat saw it", () => {
    const rng = new Rng(7);
    const players = [build({ family: "odds" }), build({ family: "random" })];
    let checked = 0;
    for (let g = 0; g < 30; g++) {
      const p = new Partido(30, g % 2);
      p.score[0] = rng.int(30);
      p.score[1] = rng.int(30);
      const d = p.deal(rng);
      const start = new Duel().copyFrom(d);
      const obs = new Observation();
      while (!d.finished) {
        const seat = d.toAct;
        const s = stateOf(start, d, seat);
        const r = rebuild(s, new Rng(g * 100 + checked));
        expect(r).not.toBeNull();
        const mine = observe(d, seat, new Observation());
        const theirs = observe(r!, seat, new Observation());
        expect(Array.from(theirs.d.dealt)).toEqual(Array.from(mine.d.dealt));
        expect(Array.from(theirs.d.hand)).toEqual(Array.from(mine.d.hand));
        expect(Array.from(theirs.d.points)).toEqual(Array.from(mine.d.points));
        expect(Array.from(theirs.d.said)).toEqual(Array.from(mine.d.said));
        expect(Array.from(theirs.legal.slice(0, theirs.nLegal)).sort()).toEqual(
          Array.from(mine.legal.slice(0, mine.nLegal)).sort(),
        );
        checked++;
        d.apply(players[seat].act(observe(d, seat, obs), rng));
      }
    }
    expect(checked).toBeGreaterThan(100);
  });

  it("only ever send a legal move, whatever the state", () => {
    const rng = new Rng(3);
    const p = new Partido(30, 0);
    const d = p.deal(rng);
    const s = stateOf(new Duel().copyFrom(d), d, d.toAct);
    for (const rated of ROSTER) {
      const bot = build(rated.spec);
      expect(s.legal).toContain(decide(bot, s, rng));
    }
    // A state no deal can replay (a move the sim refuses) has no answer: the server plays it.
    const broken = { ...s, moves: [[s.seat, 47]] };
    expect(decide(build({ family: "random" }), broken, rng)).toBeNull();
  });

  it("offer the champion at four levels, rated and strongest first", () => {
    const levels = ROSTER.filter((b) => b.key.startsWith("deep-32-long"));
    expect(levels).toHaveLength(4);
    expect(levels.map((b) => b.elo)).toEqual([...levels.map((b) => b.elo)].sort((a, b) => b - a));
    expect(new Set(levels.map((b) => b.tier)).size).toBeGreaterThan(1);
  });

  it("keep a retired champion's games playing with the bot that replaced it", () => {
    expect(ratedBot("rl-maniac2-mem")?.key).toBe(CHAMPION.key);
    expect(ratedBot("rl-maniac2-mem~25")?.key).toBe("deep-32-long~25");
    expect(ratedBot("nobody")).toBeUndefined();
  });

  it("rebuild every decision of team manos the way the seat saw it, señas included", () => {
    const rng = new Rng(11);
    let checked = 0;
    for (const players of [4, 6]) {
      for (let g = 0; g < 12; g++) {
        const p = new MesaPartido(players, 30, g % players);
        p.score[0] = rng.int(30);
        p.score[1] = rng.int(30);
        const m = p.deal(rng);
        const start = new Mesa().copyFrom(m);
        const bots = Array.from({ length: players }, (_, i) =>
          buildTeamBot(teamKey(i % 3 ? "sheriff" : "random", i % 2 ? "live" : "socio"))!,
        );
        while (!m.finished) {
          const seat = m.toAct;
          const s = teamStateOf(start, m, seat);
          const r = rebuildMesa(s, new Rng(g * 100 + checked));
          expect(r).not.toBeNull();
          const mine = observeTeam(m, seat, new TeamObservation());
          const theirs = observeTeam(r!, seat, new TeamObservation());
          expect(Array.from(theirs.m.dealt)).toEqual(Array.from(mine.m.dealt));
          expect(Array.from(theirs.m.hand)).toEqual(Array.from(mine.m.hand));
          expect(Array.from(theirs.m.points)).toEqual(Array.from(mine.m.points));
          expect(Array.from(theirs.m.said)).toEqual(Array.from(mine.m.said));
          expect(theirs.nSeen).toBe(mine.nSeen);
          expect(Array.from(theirs.seenSena.slice(0, theirs.nSeen))).toEqual(
            Array.from(mine.seenSena.slice(0, mine.nSeen)),
          );
          expect(Array.from(theirs.legal.slice(0, theirs.nLegal))).toEqual(
            Array.from(mine.legal.slice(0, mine.nLegal)),
          );
          const action = decideTeam(bots[seat], s, rng);
          expect(s.legal).toContain(action);
          checked++;
          m.apply(bots[seat].act(observeTeam(m, seat, new TeamObservation()), rng));
        }
      }
    }
    expect(checked).toBeGreaterThan(200);
  });

  it("see the server's points and tantos when the sim counts them otherwise", () => {
    // Modo Fiesta and custom points change what a canto is worth.
    const d = new Duel().deal([0, 1, 2, 10, 11, 12], 0, 5, 5);
    const start = new Duel().copyFrom(d);
    d.apply(40);
    d.apply(46);
    const s = { ...stateOf(start, d, 0), points: [0, 7], said: [-1, 33] };
    const r = rebuild(s, new Rng(1))!;
    expect(Array.from(r.points)).toEqual([0, 7]);
    expect(Array.from(r.said)).toEqual([-1, 33]);
  });

  it("play a duelo of a pica-pica mano one against one, with its falta envido of 6", () => {
    // Seat 5 (team 1) is mano against seat 2 (team 0), who answers a falta envido.
    const d = new Duel();
    d.falta = 6;
    d.deal([0, 1, 2, 10, 11, 12], 1, 3, 20);
    const start = new Duel().copyFrom(d);
    d.apply(42);
    const s: BotState = {
      ...stateOf(start, d, 0),
      seat: 2,
      to_act: 2,
      mano: 5,
      moves: [[5, 42]],
      said: [-1, -1, -1, -1, -1, -1],
      players: 6,
      duel: [2, 5],
      falta: 6,
    };
    const solo = duelState(s);
    expect(solo).toMatchObject({ seat: 0, to_act: 0, mano: 1, moves: [[1, 42]], players: 2 });
    expect(solo.said).toEqual([-1, -1]);
    const r = rebuild(solo, new Rng(1))!;
    expect(r.envidoValue(true, 1)).toBe(6); // (15.8), not the 10 the leader lacks
    expect(s.legal).toContain(decide(build(CHAMPION.spec), solo, new Rng(1)));
  });

  it("know the table's falta envido, and that a flor ended the envido", () => {
    const start = new Duel().deal([0, 1, 2, 10, 11, 12], 0, 20, 5);
    const s = stateOf(start, start, 0);
    const worth = (falta: number, team: number) => {
      const d = rebuild({ ...s, falta }, new Rng(1))!;
      d.apply(42);
      return d.envidoValue(true, team);
    };
    expect([worth(0, 1), worth(10, 1), worth(-1, 0), worth(-1, 1)]).toEqual([10, 10, 10, 25]);

    // The rival's flor: the server's points stand, and no envido is left to sing.
    const flor = {
      ...s,
      flor: true,
      points: [0, 3],
      legal: s.legal.filter((a) => a < 40 || a > 42),
    };
    const d = rebuild(flor, new Rng(1))!;
    expect(Array.from(d.points)).toEqual([0, 3]);
    expect(d.envidoOpen()).toBe(false);
    for (let seed = 0; seed < 10; seed++)
      expect(flor.legal).toContain(decide(build(CHAMPION.spec), flor, new Rng(seed)));
  });

  it("offer no señas where the table has none to make", () => {
    const m = new MesaPartido(4, 30, 0).deal(new Rng(5));
    const s = teamStateOf(new Mesa().copyFrom(m), m, m.toAct);
    const legal = s.legal.filter((a) => !isSena(a));
    for (let seed = 0; seed < 20; seed++)
      expect(legal).toContain(
        decideTeam(buildTeamBot(teamKey("sheriff", "live"))!, { ...s, legal }, new Rng(seed)),
      );
  });

  it("team bots only ever send a legal move, and none when nothing replays", () => {
    const rng = new Rng(5);
    const m = new MesaPartido(4, 30, 0).deal(rng);
    const s = teamStateOf(new Mesa().copyFrom(m), m, m.toAct);
    const bot = buildTeamBot(teamKey("sheriff", "live"))!;
    expect(s.legal).toContain(decideTeam(bot, s, rng));
    const broken = { ...s, moves: [[s.seat, 47]] };
    expect(decideTeam(bot, broken, rng)).toBeNull();
  });
});
