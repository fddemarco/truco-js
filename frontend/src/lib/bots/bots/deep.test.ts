// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardId as c, RANK } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { Rng } from "../sim/rng.ts";
import {
  actionOf,
  DeepBot,
  DeepNet,
  INPUTS,
  MAZO,
  MOVES,
  NO_QUIERO,
  read,
  SLOTS,
  Sparse,
  type HistoryKind,
} from "./deep.ts";
import { build, Observation, observe } from "./index.ts";

const HISTORIES: HistoryKind[] = ["stats", "set", "gru"];
const net = (history: HistoryKind = "stats", hidden = 16) =>
  new DeepNet({ hidden, history }).init(new Rng(7));

/** The duel with the rival's unplayed cards swapped for others nobody has seen. */
function redeal(d: Duel, seat: number, rng: Rng): Duel {
  const e = new Duel().copyFrom(d);
  const used = new Set(d.dealt);
  for (let i = (1 - seat) * 3; i < (1 - seat) * 3 + 3; i++) {
    if (e.hand[i] < 0) continue;
    let card = rng.int(40);
    while (used.has(card)) card = rng.int(40);
    used.add(card);
    e.dealt[i] = e.hand[i] = card;
  }
  return e;
}

describe("the deep bot", () => {
  it.each(HISTORIES)("plays whole partidos with legal moves (%s)", (history) => {
    const rng = new Rng(1);
    const bots = [new DeepBot(net(history)), build({ family: "scorekeeper" })];
    const obs = new Observation();
    for (let g = 0; g < 5; g++) {
      const p = new Partido(30, g & 1);
      for (const b of bots) b.reset?.();
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) {
          observe(d, d.toAct, obs);
          const a = bots[d.toAct].act(obs, rng);
          expect(obs.isLegal(a)).toBe(true);
          d.apply(a);
        }
        p.close();
      }
    }
  });

  it.each(HISTORIES)("never uses the rival's hidden cards (%s)", (history) => {
    const rng = new Rng(2);
    // Two bots with the same net; one is always shown other hidden cards.
    const bot = new DeepBot(net(history));
    const blind = new DeepBot(net(history));
    const rival = build({ family: "scorekeeper" });
    const obs = new Observation();
    for (let g = 0; g < 5; g++) {
      const p = new Partido(30, g & 1);
      bot.reset();
      blind.reset();
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) {
          if (d.toAct === 1) {
            d.apply(rival.act(observe(d, 1, obs), rng));
            continue;
          }
          blind.think(observe(redeal(d, 0, rng), 0, obs));
          const a = bot.act(observe(d, 0, obs));
          expect(Array.from(blind.p)).toEqual(Array.from(bot.p));
          d.apply(a);
        }
        p.close();
      }
    }
  });

  it("sees its cards strongest first, and two of the same rank as one move", () => {
    const d = new Duel().deal(
      [c(4, "copa"), c(1, "espada"), c(4, "oro"), c(5, "oro"), c(6, "oro"), c(7, "copa")],
      0,
      0,
      0,
    );
    const x = new Sparse();
    const mask = new Uint8Array(MOVES);
    const slots = new Int8Array(SLOTS);
    const obs = observe(d, 0, new Observation());
    read(obs, x, mask, slots);
    expect(Array.from(slots, (s) => RANK[s])).toEqual([14, 1, 1]);
    expect(Array.from(mask.subarray(0, 3))).toEqual([1, 1, 0]);
    expect(actionOf(obs, 0, slots)).toBe(c(1, "espada"));
    expect(actionOf(obs, SLOTS + 3, slots)).toBe(A.TRUCO);
    for (let k = 0; k < x.n; k++) expect(x.at[k]).toBeLessThan(INPUTS);
  });

  it("never refuses a canto that then ends the partido (11.10)", () => {
    const d = new Duel().deal(
      [c(4, "copa"), c(5, "copa"), c(4, "oro"), c(5, "oro"), c(6, "oro"), c(7, "copa")],
      1,
      20,
      29,
    );
    d.apply(A.TRUCO);
    const bot = new DeepBot(net());
    bot.think(observe(d, 0, new Observation()));
    expect(bot.mask[NO_QUIERO]).toBe(0);
    expect(bot.mask[MAZO]).toBe(0);
  });

  it("keeps its weights as text to within half a step of 8 bits", () => {
    for (const history of HISTORIES) {
      const a = net(history);
      const b = DeepNet.parse(a.shape, a.toString());
      let max = 0;
      for (const v of a.w) max = Math.max(max, Math.abs(v));
      for (let i = 0; i < a.w.length; i++)
        expect(Math.abs(a.w[i] - b.w[i])).toBeLessThan((max / 127) * 0.51);
    }
  });
});
