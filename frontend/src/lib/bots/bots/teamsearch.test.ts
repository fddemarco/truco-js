// @vitest-environment node
import { describe, expect, it } from "vitest";
import { MesaPartido } from "../sim/mesa.ts";
import { Rng } from "../sim/rng.ts";
import { DeepNet } from "./deep.ts";
import { observeTeam, TeamObservation } from "./team.ts";
import { TeamDeepBot, teamParts, teamShape } from "./teamdeep.ts";
import { partidoChance, TeamSearchBot } from "./teamsearch.ts";

const paramsOf = (share: number) => {
  const shape = { hidden: 8, share };
  return { ...shape, weights: new DeepNet(teamShape(shape)).init(new Rng(7)).toString() };
};

/** Plays whole manos, `bot` in every seat, and hands each turn's move to `each`. */
function play(bot: TeamSearchBot, manos: number, each?: (o: TeamObservation, a: number) => void) {
  const rng = new Rng(3);
  const obs = new TeamObservation();
  const p = new MesaPartido(4, 30, 0);
  for (let k = 0; k < manos; k++) {
    const m = p.deal(rng);
    while (!m.finished) {
      const o = observeTeam(m, m.toAct, obs);
      const a = bot.act(o, rng);
      expect(o.isLegal(a)).toBe(true);
      each?.(o, a);
      m.apply(a);
    }
    p.close();
    if (p.finished) break;
  }
}

describe("the net that thinks before it plays", () => {
  it.each([0, 1])("plays legal moves (share %i)", (share) => {
    play(new TeamSearchBot({ ...paramsOf(share), samples: 4 }), 4);
  });

  it("plays as the net does when what comes out of thinking counts nothing", () => {
    const params = paramsOf(1);
    const net = new TeamDeepBot(...teamParts(params));
    play(new TeamSearchBot({ ...params, eta: 0 }), 4, (o, a) =>
      expect(net.act(o, new Rng(1))).toBe(a),
    );
  });

  it("decides without the rivals' cards: others in their hands change nothing", () => {
    const params = { ...paramsOf(1), samples: 4 };
    const cards = [0, 11, 22, 3, 14, 25, 6, 17, 28, 9, 30, 1];
    const other = [0, 11, 22, 4, 15, 26, 6, 17, 28, 10, 31, 2];
    const act = (dealt: number[]) => {
      const m = new MesaPartido(4, 30, 3).deal(null, dealt);
      const o = observeTeam(m, m.toAct, new TeamObservation());
      return new TeamSearchBot(params).act(o, new Rng(5));
    };
    expect(act(other)).toBe(act(cards));
  });

  it("knows a partido already won or lost, and that more points are better", () => {
    expect(partidoChance(30, 12, 30, 1)).toBe(1);
    expect(partidoChance(12, 30, 30, 1)).toBe(0);
    expect(partidoChance(10, 10, 30, 0)).toBeCloseTo(0.5);
    expect(partidoChance(20, 10, 30, 0)).toBeGreaterThan(partidoChance(15, 10, 30, 0));
  });
});
