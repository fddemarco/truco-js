// @vitest-environment node
import { checkGame } from "@games/lab/conformance";
import { describe, expect, it } from "vitest";
import { DeepNet, MOVES, Sparse } from "../bots/deep.ts";
import { teamShape } from "../bots/teamdeep.ts";
import { FALTA_ENVIDO, NO_QUIERO, QUIERO } from "../sim/actions.ts";
import { TeamTable } from "../sim/teamTable.ts";
import { Rng } from "../sim/rng.ts";
import { DEFAULTS, widen, type Collected, type LossStats } from "./deep.ts";
import { lineup, lineupOf, teamTable } from "./teamTableGame.ts";
import { faltaShort, TeamDeepTrainer, TeamHand, type TeamDeepOptions } from "./teamDeep.ts";
import { SHARED_HELD_OUT, SHARED_POOL, TEAM_HELD_OUT, TEAM_POOL } from "./teamRun.ts";

const shape = teamShape({ hidden: 8 });
const options = (players: number, more: Partial<TeamDeepOptions> = {}): TeamDeepOptions => ({
  ...DEFAULTS,
  shape,
  pool: ["local-sheriff@live", "local-tidy+local-bluffer"].map(lineup),
  players,
  share: false,
  layer: "live",
  mixed: 0.3,
  mute: 0.3,
  replayShare: 0.5,
  batch: 8,
  ...more,
});

/** One thread's side, run here. */
function hand(o: TeamDeepOptions, seed = 1): TeamHand {
  const w = new DeepNet(shape).init(new Rng(2)).w;
  const share = () => {
    const b = new SharedArrayBuffer(w.length * 4);
    new Float32Array(b).set(w);
    return b;
  };
  const h = new TeamHand();
  h.handle({ do: "start", o: { ...o, seed }, w: share(), avg: share(), g: share(), hand: 0 });
  const W = new Float64Array(31 * 31 * 2).map((_, i) => {
    const a = Math.floor(i / 62);
    const b = Math.floor(i / 2) % 31;
    return a >= 30 ? 1 : b >= 30 ? 0 : 0.5 + (a - b) / 60;
  });
  h.handle({ do: "rivals", W, poolW: o.pool.map(() => W) });
  return h;
}

describe("the lab's adapter for truco with partners", () => {
  it("keeps the lab's contract", () => {
    checkGame(teamTable, lineup("local-sheriff@liar"), lineup("local-tidy+local-bluffer@live"), {
      target: 15,
      units: 8,
    });
  });

  it("holds teams out of training", () => {
    for (const name of TEAM_HELD_OUT) expect(TEAM_POOL).not.toContain(name);
    for (const name of SHARED_HELD_OUT) expect(SHARED_POOL).not.toContain(name);
  });
});

it("widens a net without changing how it plays", () => {
  const net = new DeepNet(shape).init(new Rng(3));
  const wide = widen(net, 20, new Rng(4));
  const rng = new Rng(5);
  const mask = new Uint8Array(MOVES).fill(1);
  const [p, q] = [new Float32Array(MOVES), new Float32Array(MOVES)];
  for (let k = 0; k < 20; k++) {
    const x = new Sparse(shape.inputs);
    for (let i = 0; i < shape.inputs!; i++) if (rng.next() < 0.1) x.add(i, rng.next());
    net.forward(x, null, mask, p);
    wide.forward(x, null, mask, q);
    for (let a = 0; a < MOVES; a++) expect(q[a]).toBeCloseTo(p[a], 5);
  }
});

it("counts how far a lost falta envido was from winning", () => {
  // Suits of ten cards: seat 0 holds 7 and 6 of the first (33), seat 1 has no pair.
  const play = (answer: number, singer: number) => {
    const m = new TeamTable().deal([6, 5, 20, 0, 11, 22, 1, 12, 23, 2, 13, 24], 4, singer, 0, 0);
    m.apply(FALTA_ENVIDO);
    m.apply(answer);
    return m;
  };
  const m = play(QUIERO, 1);
  expect(m.envidoTeam).toBe(0);
  const gap = Math.max(m.tallyOf(0), m.tallyOf(2)) - Math.max(m.tallyOf(1), m.tallyOf(3));
  expect(gap).toBeGreaterThan(0);
  expect(faltaShort(m, 1)).toBeCloseTo(gap / 33);
  expect(faltaShort(m, 0)).toBe(0); // it won
  expect(faltaShort(play(NO_QUIERO, 1), 1)).toBe(0);
});

it("learns from another net how much it likes each move", async () => {
  const trainer = new TeamDeepTrainer(options(4, { randomStart: 0.3 }));
  await trainer.ready();
  try {
    const weights = new DeepNet(shape).init(new Rng(9)).toString();
    const teacher = lineupOf("t", [{ family: "team-deep", params: { hidden: 8, weights } }]);
    const losses: LossStats[] = [];
    for (let k = 0; k < 6; k++) losses.push(await trainer.imitate(teacher, 40, 0.1, 0.005));
    expect(losses.at(-1)!.steps).toBeGreaterThan(0);
    expect(losses.at(-1)!.loss).toBeLessThan(losses[0].loss);
  } finally {
    await trainer.close();
  }
}, 30_000);

describe.each([4, 6])("training a team net, %i players", (players) => {
  it("prices every legal move of the decisions it replays, the same twice", () => {
    const collect = () =>
      hand(options(players)).handle({ do: "collect", matches: 6, wins: [0.5, 0.5] }) as Collected;
    const a = collect();
    expect(a.steps).toBeGreaterThan(20);
    expect(a.squares).toBeGreaterThan(0);
    expect(collect()).toEqual(a);
  });
});

describe("the team trainer", () => {
  it("learns from a teacher and from play, on its threads", async () => {
    const o = options(4);
    const trainer = await new TeamDeepTrainer(o).ready();
    try {
      const teacher = lineup("local-sheriff@live");
      const losses: LossStats[] = [];
      for (let k = 0; k < 6; k++) losses.push(await trainer.imitate(teacher, 40, 0.1, 0.005));
      expect(losses.at(-1)!.loss).toBeLessThan(losses[0].loss * 0.9);
      await trainer.price(200, 1);
      const before = trainer.net.w.slice();
      const s = await trainer.update(0.001);
      expect(Number.isFinite(s.loss)).toBe(true);
      expect(trainer.net.w).not.toEqual(before);
      // What it saves plays at the lab's table.
      const saved = lineupOf("saved", [trainer.spec("saved")]);
      checkGame(teamTable, saved, lineup("local-tidy"), { target: 6, units: 2 });
    } finally {
      await trainer.close();
    }
  }, 30_000);
});
