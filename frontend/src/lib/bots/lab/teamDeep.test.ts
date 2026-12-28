// @vitest-environment node
import { checkGame } from "@juegos/lab/conformance";
import { describe, expect, it } from "vitest";
import { DeepNet } from "../bots/deep.ts";
import { teamShape } from "../bots/teamdeep.ts";
import { Rng } from "../sim/rng.ts";
import { DEFAULTS, type Collected, type LossStats } from "./deep.ts";
import { lineup, lineupOf, mesa } from "./mesaGame.ts";
import { TeamDeepTrainer, TeamHand, type TeamDeepOptions } from "./teamDeep.ts";
import { SHARED_HELD_OUT, SHARED_POOL, TEAM_HELD_OUT, TEAM_POOL } from "./teamRun.ts";

const shape = teamShape({ hidden: 8 });
const options = (players: number, more: Partial<TeamDeepOptions> = {}): TeamDeepOptions => ({
  ...DEFAULTS,
  shape,
  pool: ["local-sheriff@live", "local-prolijo+local-mentiroso"].map(lineup),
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
    checkGame(mesa, lineup("local-sheriff@liar"), lineup("local-prolijo+local-mentiroso@live"), {
      target: 15,
      units: 8,
    });
  });

  it("holds teams out of training", () => {
    for (const name of TEAM_HELD_OUT) expect(TEAM_POOL).not.toContain(name);
    for (const name of SHARED_HELD_OUT) expect(SHARED_POOL).not.toContain(name);
  });
});

describe.each([4, 6])("training a team net, %i players", (players) => {
  it("prices every legal move of the decisions it replays, the same twice", () => {
    const collect = () =>
      hand(options(players)).handle({ do: "collect", partidos: 6, wins: [0.5, 0.5] }) as Collected;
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
      checkGame(mesa, saved, lineup("local-prolijo"), { target: 6, units: 2 });
    } finally {
      await trainer.close();
    }
  }, 30_000);
});
