// @vitest-environment node
import { describe, expect, it } from "vitest";
import { countRates, format, RATES } from "../lab/habits.ts";
import { ratedBot, ROSTER } from "../roster.ts";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { DeepBot, DeepNet, shapeOf } from "./deep.ts";
import { HABIT_NAMES, HabitBot, without } from "./habits.ts";
import { Observation, observe } from "./index.ts";

const CHAMPION = ROSTER[0].spec;
const net = () => DeepNet.parse(shapeOf(CHAMPION.params!), String(CHAMPION.params!.weights));
const act = (bot: DeepBot, d: Duel) => bot.act(observe(d, d.toAct, new Observation()));
const [LOW, MID, FIG, ANCHO] = [c(5, "coin"), c(11, "club"), c(12, "club"), c(1, "sword")];

describe("a habit switched off", () => {
  /** Hand with the ancho, a 12 and a 5. */
  const opening = () => new Duel().deal([ANCHO, FIG, LOW, c(3, "coin"), MID, c(4, "cup")], 0, 0, 0);
  /** Last round, one each, my 5 against a 12 on the table, and no truco sung. */
  const lost = () => {
    const d = new Duel().deal([c(3, "cup"), c(10, "club"), LOW, MID, c(2, "sword"), FIG], 1, 0, 0);
    for (const move of [MID, c(3, "cup"), c(10, "club"), c(2, "sword"), FIG]) d.apply(move);
    return d;
  };

  it("changes the move of that habit", () => {
    expect(act(new DeepBot(net()), opening())).toBe(LOW);
    expect(act(new HabitBot(net(), "leadHigh"), opening())).toBe(ANCHO);
    expect(act(new DeepBot(net()), lost())).toBe(A.TRUCO);
    expect(act(new HabitBot(net(), "lastBluff"), lost())).not.toBe(A.TRUCO);
  });

  it("leaves every other move alone", () => {
    expect(act(new HabitBot(net(), "lastBluff"), opening())).toBe(LOW);
    expect(act(new HabitBot(net(), "leadHigh"), lost())).toBe(A.TRUCO);
  });

  it("only knows the habits listed", () => {
    expect(() => new HabitBot(net(), "nope")).toThrow("habit: nope");
  });

  it("plays whole matches with legal moves, whatever the habit", () => {
    for (const habit of HABIT_NAMES) {
      const measured = countRates(CHAMPION, [without(CHAMPION, habit)], 1, 5);
      expect(Object.keys(measured.rates)).toEqual(Object.keys(RATES));
    }
  });
});

describe("counting what the champion does", () => {
  it("sees the same matches every time, and writes them as a table", () => {
    const run = () => countRates(CHAMPION, [ratedBot("bluffer")!.spec], 6, 3);
    const measured = run();
    expect(run()).toEqual(measured);
    expect(measured.rates.cheapestWinner.seen).toBeGreaterThan(5);
    const text = format({
      bot: "x",
      units: 1,
      matches: 6,
      wins: { table: 90, strong: 80 },
      worth: { deck: { table: [0.5, 0.2], strong: [-1, 0.2] } },
      ...measured,
    });
    expect(text).toContain("| deck | 0.5 +/- 0.2 | -1.0 +/- 0.2 |");
  });
});
