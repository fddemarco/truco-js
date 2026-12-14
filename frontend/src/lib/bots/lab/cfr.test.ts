// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CfrBot, infoKey, legalMacros, actionOf } from "../bots/cfr.ts";
import { build, Observation, observe } from "../bots/index.ts";
import { cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Rng } from "../sim/rng.ts";
import { Mccfr } from "./cfr.ts";
import { partidoChances } from "./rl.ts";

const W = partidoChances({ family: "odds" }, 2000, 1);

describe("cfr", () => {
  it("map macros to legal actions, strongest card first", () => {
    // seat 0: 1 espada, 4 copa, 7 oro; seat 1: 3 basto, 5 oro, 6 copa
    const d = new Duel().deal(
      [c(1, "espada"), c(4, "copa"), c(7, "oro"), c(3, "basto"), c(5, "oro"), c(6, "copa")],
      0,
      0,
      0,
    );
    const legal = new Int8Array(64);
    const n = d.legal(legal);
    const macros: number[] = [];
    const m = legalMacros(d, 0, legal, n, macros);
    expect(m).toBe(n);
    expect(macros.slice(0, 3)).toEqual([0, 1, 2]);
    expect(actionOf(d, 0, 0)).toBe(c(1, "espada"));
    expect(actionOf(d, 0, 2)).toBe(c(4, "copa"));
    for (let i = 0; i < m; i++)
      expect(Array.from(legal.slice(0, n))).toContain(actionOf(d, 0, macros[i]));
  });

  it("key info sets only on what the seat sees", () => {
    const a = new Duel().deal(
      [c(1, "espada"), c(4, "copa"), c(7, "oro"), c(3, "basto"), c(5, "oro"), c(6, "copa")],
      0,
      0,
      0,
    );
    const b = new Duel().deal(
      [c(1, "espada"), c(4, "copa"), c(7, "oro"), c(1, "basto"), c(7, "espada"), c(3, "oro")],
      0,
      0,
      0,
    );
    expect(infoKey(a, 0)).toBe(infoKey(b, 0));
    expect(infoKey(a, 1)).not.toBe(infoKey(b, 1));
  });

  it("train a small table whose strategies are distributions over legal macros", () => {
    const m = new Mccfr(W, 1);
    m.run(300);
    expect(m.nodes.size).toBeGreaterThan(100);
    const t = m.table(1);
    expect(t.meta.iterations).toBe(300);
    for (const p of Object.values(t.sets)) {
      expect(p.every((x) => x >= 0)).toBe(true);
      expect(p.reduce((s, x) => s + x, 0)).toBeGreaterThan(95);
    }
  });

  it("play legal moves from its table and fall back off it", () => {
    const m = new Mccfr(W, 2);
    m.run(300);
    const bot = new CfrBot(m.table(1), build({ family: "odds" }));
    const rng = new Rng(3);
    const obs = new Observation();
    for (let k = 0; k < 50; k++) {
      const deck = Array.from({ length: 40 }, (_, i) => i);
      rng.shuffle(deck);
      const d = new Duel().deal(deck.slice(0, 6), k % 2, 0, 0);
      while (!d.finished) {
        const seat = d.toAct;
        observe(d, seat, obs);
        const a = bot.act(obs, rng);
        expect(obs.isLegal(a)).toBe(true);
        d.apply(a);
      }
    }
    expect(bot.hits).toBeGreaterThan(0);
  });
});
