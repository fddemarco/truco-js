// @vitest-environment node
import { describe, expect, it } from "vitest";
import paper from "$lib/bots/notebook/research/2026-12-30-state-of-the-bots.md?raw";
import type { Step } from "./levels";
import { CIRCLE_WINS, GUESSES } from "./paper";
import { SEMINAR } from "./seminar";
import {
  afterSena,
  afterSilence,
  against,
  answersToEnvido,
  answersToTruco,
  circleMix,
  edgeFor,
  faltaBreakEven,
  faltaPaysFrom,
  gains,
  hiddenDeals,
  HOLDS_ONE,
  marginOf,
  pairsNeeded,
  update,
} from "./theory";
import {
  acceptValue,
  partidoChance,
  pTantoAtLeast,
  scoreBreakEven,
  tantoDistribution,
} from "./truco";

const steps = (id: string) => SEMINAR.find((level) => level.id === `seminario-${id}`)!.steps;
/** What a question marks as right, in English. */
function answerOf(id: string, prompt: RegExp): string {
  const step = steps(id).find(
    (s): s is Extract<Step, { kind: "choice" }> => s.kind === "choice" && prompt.test(s.prompt.en),
  )!;
  return step.options![step.answer].en;
}
const said = (id: string) => JSON.stringify(steps(id));

describe("the seminar's questions", () => {
  it("counts the hands that are left", () => {
    expect(hiddenDeals(1, 0)).toBe(7770);
    expect(answerOf("juego", /played a card/)).toBe(String(hiddenDeals(1, 1)));
    expect(hiddenDeals(1, 3)).toBe(1);
    // Two partners and three rivals: 37! / (3!⁵ · 22!).
    expect(hiddenDeals(5, 0) / 1.575e18).toBeCloseTo(1, 2);
  });

  it("asks for as much envido as partido", () => {
    const bar = faltaBreakEven(10, 10, edgeFor(0.86, 10));
    expect(answerOf("precio", /86%/)).toBe(`${Math.round(bar * 100)}%`);
    expect(faltaBreakEven(10, 10, edgeFor(0.3, 10))).toBeLessThan(0.3);
    expect(answerOf("precio", /much better/)).toBe("Quiero");
  });

  it("doesn't tell two players apart with 10 partidos", () => {
    expect(marginOf(0.6, 5)).toBeCloseTo(0.3, 2);
    expect(answerOf("suerte", /6 of 10/)).toBe("There is no telling");
  });

  it("doesn't judge a quiero by how it went", () => {
    expect(acceptValue(0.4, 2)).toBeCloseTo(-0.4);
    expect(acceptValue(0.4, 2)).toBeGreaterThan(-1);
    expect(answerOf("jugadas", /40%/)).toMatch(/^No/);
  });

  it("doubts a rival who lies one time in five", () => {
    expect(afterSena(0.2)).toBeCloseTo(0.31, 2);
    expect(answerOf("senas", /1 of every 5/)).toBe("That they are lying");
  });

  it("accepts the falta of whoever raises with anything, and not that of a 31", () => {
    const dist = tantoDistribution();
    const wins = 1 - pTantoAtLeast(dist, 28); // mano: 27 ties are yours (11.6)
    expect(wins).toBeCloseTo(0.83, 2);
    // Refusing gives the 2 points of the envido (Anexo B).
    expect(partidoChance(0, 2)).toBeLessThan(0.5);
    expect(wins).toBeGreaterThan(partidoChance(0, 2));
    expect(answerOf("explotable", /27 as mano/)).toBe("Quiero");
  });

  it("raises a 20 to falta against whoever only accepts with 31", () => {
    expect(said("explotable")).toContain("31 or more");
    const { falta, accept, refuse } = answersToEnvido(20, 20, 31);
    expect(falta).toBeGreaterThan(Math.max(accept, refuse));
  });

  it("says what the paper measured", () => {
    for (const number of ["72.6%", "73.8%", "73.6%", "26.9%", "65.7%", "70.1%"]) {
      expect(said("explotable")).toContain(number);
      expect(paper).toContain(number);
    }
    expect(said("red")).toContain("91.7% to 81.7%");
    expect(paper).toContain("from 91.7% to 81.7%");
    expect(paper).toContain("13,258");
    // 370 inputs, two layers of 32 and 10 moves, each with its bias.
    expect(371 * 32 + 33 * 32 + 33 * 10).toBe(13258);
    // "As if between ten cards": e to the nats of Table 10.
    expect(GUESSES.map(({ rules }) => Math.round(Math.exp(rules)))).toEqual([10, 7, 6]);
    expect(CIRCLE_WINS[1][0]).toBe(0.73);
  });
});

describe("the theory", () => {
  it("keeps equals equal, and mirrors an edge", () => {
    expect(partidoChance(7, 7)).toBeCloseTo(0.5);
    expect(partidoChance(3, 9, 0.2)).toBeCloseTo(1 - partidoChance(9, 3, -0.2));
    expect(partidoChance(10, 10, edgeFor(0.7, 10))).toBeCloseTo(0.7, 1);
    // The truco's bar moves much less than the falta's.
    const edge = edgeFor(0.86, 10);
    expect(scoreBreakEven(10, 10, 2, 1, edge)).toBeLessThan(0.4);
  });

  it("has no falta for the partido in the buenas", () => {
    expect(() => faltaBreakEven(16, 3)).toThrow();
    expect(() => answersToEnvido(25, 20, 28, 14)).toThrow();
  });

  it("needs four times the pairs for half the edge", () => {
    expect(pairsNeeded(0.52) / pairsNeeded(0.54)).toBeCloseTo(4, 1);
    expect(marginOf(0.55, pairsNeeded(0.55, -0.2), -0.2)).toBeLessThanOrEqual(0.05);
    expect(marginOf(0.55, pairsNeeded(0.55, -0.2) - 1, -0.2)).toBeGreaterThan(0.05);
  });

  it("solves each update: no other policy has a lower loss", () => {
    const old = [0.2, 0.5, 0.3];
    const g = gains([0.4, 0.5, 0.45]);
    const [lambda, beta] = [2, 0.01];
    const sigma = Math.sqrt(g.reduce((sum, v) => sum + v * v, 0) / 3);
    const loss = (p: number[]) =>
      p.reduce(
        (sum, v, i) =>
          sum - (v * g[i]) / sigma + beta * v * Math.log(v) + lambda * v * Math.log(v / old[i]),
        0,
      );
    const best = update(old, g, lambda, beta);
    expect(best.reduce((sum, v) => sum + v)).toBeCloseTo(1);
    for (const [i, j] of [
      [0, 1],
      [1, 2],
      [2, 0],
    ])
      for (const step of [-0.01, 0.01]) {
        const other = [...best];
        other[i] += step;
        other[j] -= step;
        expect(loss(other)).toBeGreaterThan(loss(best));
      }
  });

  it("answers a truco by the hand", () => {
    const [no, yes] = answersToTruco(0.1, 0);
    expect(no).toBeGreaterThan(yes);
    const [no2, yes2, raise] = answersToTruco(0.9, 0);
    expect(yes2).toBeGreaterThan(no2);
    expect(raise).toBeGreaterThan(yes2);
  });

  it("learns from a silence, more the better one looks", () => {
    expect(afterSena(0)).toBe(1);
    expect(afterSilence(0, 0)).toBeCloseTo(HOLDS_ONE);
    expect(afterSilence(1, 0)).toBe(0);
    expect(afterSilence(0.8, 0)).toBeLessThan(afterSilence(0.4, 0));
  });

  it("raises with nothing only if they fold enough", () => {
    expect(faltaPaysFrom(20, 20)).toBe(30);
    // With 33, a rival who folds nearly everything is paid better with a quiero.
    expect(faltaPaysFrom(33, 20)).toBeNull();
    expect(answersToEnvido(20, 20, 20).fold).toBe(0);
    expect(answersToEnvido(20, 20, 20).falta).toBe(0); // ties are the mano's (11.6)
  });

  it("leaves nobody an edge at the equilibrium of the circle", () => {
    const mix = circleMix(CIRCLE_WINS);
    expect(mix.reduce((sum, v) => sum + v)).toBeCloseTo(1);
    for (const wins of against(CIRCLE_WINS, mix)) expect(wins).toBeCloseTo(0.5);
  });
});
