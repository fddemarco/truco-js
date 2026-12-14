import { describe, expect, it } from "vitest";
import { build, Observation, observe } from "./bots/index.ts";
import { Duel } from "./sim/duel.ts";
import { Partido } from "./sim/partido.ts";
import { Rng } from "./sim/rng.ts";
import { decide, rebuild } from "./host.ts";
import { ROSTER } from "./roster.ts";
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
    // A state no deal can replay (a move the sim refuses) still gets a legal move.
    const broken = { ...s, moves: [[s.seat, 47]] };
    expect(s.legal).toContain(decide(build({ family: "random" }), broken, rng));
  });

  it("offer the champion at four levels, rated and strongest first", () => {
    const levels = ROSTER.filter((b) => b.key.startsWith("rl-maniac2-mem"));
    expect(levels).toHaveLength(4);
    expect(levels.map((b) => b.elo)).toEqual([...levels.map((b) => b.elo)].sort((a, b) => b - a));
    expect(new Set(levels.map((b) => b.tier)).size).toBeGreaterThan(1);
  });
});
