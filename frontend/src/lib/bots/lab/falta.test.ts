// @vitest-environment node
import { describe, expect, it } from "vitest";
import { buildTeam, observeTeam, TeamObservation } from "../bots/team.ts";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { TeamTable } from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import { barFor, envidoWins } from "./faltaReader.ts";
import { faltas } from "./faltaReport.ts";
import { resolveTeam } from "./team.ts";
import { SHARED_POOL, TEAM_POOL, withReaders } from "./teamRun.ts";

/** Seat 1 holds 30 of tally (7 and 3 de coin), and nobody else a pair of the same suit worth more. */
const HANDS = [
  [c(1, "sword"), c(2, "cup"), c(4, "club")],
  [c(7, "coin"), c(3, "coin"), c(4, "cup")],
  [c(5, "sword"), c(10, "cup"), c(6, "club")],
  [c(5, "cup"), c(11, "club"), c(4, "sword")],
].flat();

/** What a reader says to a falta, the match being at these scores. */
function answer(name: string, scores: [number, number], first: number[]): number {
  const m = new TeamTable().deal(HANDS, 4, 0, ...scores);
  for (const a of first) m.apply(a);
  expect(m.toAct).toBe(1);
  m.signals.fill(m.signalsPerTurn); // no signals left: it has to answer
  return buildTeam(resolveTeam(name)).act(observeTeam(m, 1, new TeamObservation()), new Rng(1));
}

const FALTA = [A.FALTA_ENVIDO];

describe("the bot that reads the falta envido", () => {
  const base = "local-caller@partner"; // wants any envido from 20

  it("says no to one sung out of nothing, where its base says quiero", () => {
    expect(envidoWins(30, 2)).toBeLessThan(90);
    expect(answer(base, [0, 0], FALTA)).toBe(A.QUIERO);
    expect(answer(`reads-falta/90/${base}`, [0, 0], FALTA)).toBe(A.NO_QUIERO);
    expect(answer(`reads-falta/75/${base}`, [0, 0], FALTA)).toBe(A.QUIERO);
  });

  it("wants it with less the fewer points are at stake", () => {
    const bars = [15, 9, 6, 5, 3, 2, 1].map((points) => barFor(points, 90, false));
    expect(bars).toEqual([90, 90, 90, 75, 75, 0, 0]);
    expect(barFor(9, 90, true)).toBeLessThan(90); // it answers their own envido
    expect(barFor(4, 50, false)).toBe(50);
    // 30 of tally wins 87%: not for ten points, but for four.
    expect(answer(`reads-falta/90/${base}`, [20, 0], FALTA)).toBe(A.NO_QUIERO);
    expect(answer(`reads-falta/90/${base}`, [26, 0], FALTA)).toBe(A.QUIERO);
  });

  it("answers another envido as its base does", () => {
    expect(answer(`reads-falta/90/${base}`, [0, 0], [A.ENVIDO])).toBe(A.QUIERO);
  });

  it("lowers the bar for a falta that raises its own envido", () => {
    const m = new TeamTable().deal(HANDS, 4, 3, 0, 0);
    m.apply(A.ENVIDO);
    m.apply(A.FALTA_ENVIDO);
    m.signals.fill(m.signalsPerTurn);
    expect(m.toAct).toBe(1);
    const bot = buildTeam(resolveTeam(`reads-falta/90/${base}`));
    expect(bot.act(observeTeam(m, 1, new TeamObservation()), new Rng(1))).toBe(A.QUIERO);
  });

  it("varied: is one bot for the whole match, and another in the next", () => {
    const bot = buildTeam(resolveTeam(`varied/${base}`));
    const m = new TeamTable().deal(HANDS, 4, 0, 0, 0);
    m.apply(A.FALTA_ENVIDO);
    m.signals.fill(m.signalsPerTurn);
    const obs = observeTeam(m, 1, new TeamObservation());
    const rng = new Rng(1);
    const said = new Set<number>();
    for (let g = 0; g < 40; g++) {
      bot.reset!();
      const first = bot.act(obs, rng);
      for (let k = 0; k < 5; k++) expect(bot.act(obs, rng)).toBe(first);
      said.add(first);
    }
    expect([...said].sort()).toEqual([A.QUIERO, A.NO_QUIERO]);
  });
});

it("counts the faltas a bot sings", () => {
  const r = faltas("local-falta-lover@alone", "local-cautious@alone", 4, 4, 1);
  expect(r.faltas.length).toBeGreaterThan(r.matches);
  expect(r.faltas.every((f) => f.open && !f.wanted && f.won)).toBe(true);
  expect(faltas("local-cautious@alone", "local-falta-lover@alone", 4, 4, 1).faltas).toEqual([]);
});

it("trains against every rule bot twice, with the bar and without it", () => {
  for (const pool of [TEAM_POOL, SHARED_POOL]) {
    const all = withReaders(pool);
    expect(all.slice(0, pool.length)).toEqual(pool);
    for (const name of all.slice(pool.length)) {
      const { family, params } = resolveTeam(name);
      expect(family).toBe("reads-falta");
      expect(pool).toContain(params!.base);
    }
  }
});
