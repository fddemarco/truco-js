import { describe, expect, it } from "vitest";
import { ADVANCED } from "./advanced";
import type { Step } from "./levels";
import {
  allHands,
  bluffBreakEven,
  DECK,
  breakEven,
  cards,
  envidoPoints,
  equilibriumBluffShare,
  equityBreakEven,
  minimumAcceptance,
  partidoChance,
  posteriorAfterCanto,
  pTantoAtLeast,
  pWinEnvido,
  tanto,
  tantoDistribution,
  tantoDistributionGiven,
  trucoPoints,
} from "./truco";

/** The text of the option a choice step marks as right. */
function answerOf(level: string, prompt: RegExp): string {
  const step = ADVANCED.find((l) => l.id === level)!.steps.find(
    (s): s is Extract<Step, { kind: "choice" }> => s.kind === "choice" && prompt.test(s.prompt.en),
  )!;
  return step.options![step.answer].en;
}
const percent = (p: number, digits = 0) => `${(p * 100).toFixed(digits)}%`;

describe("advanced lessons: the numbers they teach", () => {
  const prior = tantoDistribution();

  it("counts the sample space and the suited pair", () => {
    expect(pTantoAtLeast(prior, 20)).toBeCloseTo(147 / 247, 12);
    const mean = [...prior].reduce((sum, [k, v]) => sum + k * v, 0);
    expect(mean).toBeCloseTo(17.36, 2);
    expect(Math.round(prior.get(33)! * 9880)).toBe(Number(answerOf("probabilidad", /tanto of 33/)));
  });

  it("blocks the rival's 33 most with three 7s", () => {
    const p33 = (hand: string) => tantoDistributionGiven(cards(hand)).get(33)!;
    expect(p33("7e 6e 4o")).toBeCloseTo((3 * 35) / 7770, 12);
    expect(p33("7e 7o 7c")).toBeCloseTo(35 / 7770, 12);
    expect(p33("12e 11e 10e")).toBeCloseTo((4 * 35) / 7770, 12);
    expect(answerOf("probabilidad", /least likely to hold 33/)).toMatch(/7 de oros, 7 de copas/);
    // Face cards of one suit raise the rival's 30+ from 8.9% to 10.4%.
    expect(percent(pTantoAtLeast(prior, 30), 1)).toBe("8.9%");
    expect(percent(pTantoAtLeast(tantoDistributionGiven(cards("12e 11e 10e")), 30), 1)).toBe(
      "10.3%",
    );
  });

  it("gives the mano the ties", () => {
    const h27 = cards("5o 2o 4b");
    expect(tanto(h27)).toBe(27);
    expect(percent(pWinEnvido(h27, true), 1)).toBe("83.6%");
    expect(percent(pWinEnvido(h27, false), 1)).toBe("75.1%");
    expect(percent(prior.get(27)!, 1)).toBe("7.9%");
    expect(answerOf("probabilidad", /33 \(7 and 6/)).toBe(
      percent(pWinEnvido(cards("7e 6e 4o"), false), 1),
    );
  });

  it("updates on a canto with Bayes' rule", () => {
    const hand = cards("7o 2o 1c");
    expect(tanto(hand)).toBe(29);
    const given = tantoDistributionGiven(hand);
    expect(percent(pWinEnvido(hand, true), 0)).toBe("91%");
    expect(percent(pWinEnvido(hand, false, posteriorAfterCanto(given, 27, 0)), 1)).toBe("45.3%");
    const loose = pWinEnvido(hand, false, posteriorAfterCanto(given, 27, 0.2));
    expect(percent(loose, 1)).toBe("66.4%");
    expect(answerOf("probabilidad", /only sings envido with 30/)).toBe(
      percent(pWinEnvido(hand, true, posteriorAfterCanto(given, 30, 0))),
    );
    // Real envido querido at that chance.
    const q = envidoPoints(["real_envido"], true);
    const n = envidoPoints(["real_envido"], false);
    expect((2 * loose - 1) * q).toBeCloseTo(0.98, 1);
    expect(answerOf("valor", /real envido/)).toContain("0.98");
    expect(breakEven(q, n)).toBeCloseTo(1 / 3, 12);
  });

  it("infers the rival's cards from a declared 33", () => {
    const given = cards("7e 4b 12c");
    const unseen = DECK.filter(
      (c) => !given.some((g) => g.number === c.number && g.suit === c.suit),
    );
    const thirtyThrees = allHands(unseen).filter((h) => tanto(h) === 33);
    const withSeven = thirtyThrees.filter((h) => h.some((c) => c.number === 7 && c.suit === "oro"));
    expect(thirtyThrees.length).toBe(3 * 35);
    expect(withSeven.length).toBe(37);
    expect(answerOf("probabilidad", /declared 33/)).toMatch(/^37\/105/);
  });

  it("decides with partido equity", () => {
    // Trailing 20 to 29: refusing ends the partido, as does losing.
    expect(trucoPoints("truco", false)).toBe(1);
    expect(equityBreakEven(0.6, 0, 0)).toBe(0);
    expect(answerOf("valor", /20 to 29/)).toBe("0%");
    // Falta envido in malas: refusing gives 2 (envido, then falta).
    expect(envidoPoints(["envido", "falta_envido"], false)).toBe(2);
    expect(envidoPoints(["envido", "falta_envido"], true, [5, 14])).toBe(25);
    const refused = partidoChance(5, 16);
    expect(answerOf("valor", /falta envido/)).toBe(percent(equityBreakEven(1, 0, refused)));
    // Linear equity gives the points rule back.
    const [w0, c, Q, N] = [0.5, 0.01, 2, 1];
    expect(equityBreakEven(w0 + c * Q, w0 - c * Q, w0 - c * N)).toBeCloseTo(breakEven(Q, N), 12);
  });

  it("solves the polarized bluffing game", () => {
    const truco = [trucoPoints("truco", true), trucoPoints("truco", false), 1] as const;
    const x = equilibriumBluffShare(truco[0], truco[1]);
    expect(x).toBe(1 / 4);
    expect(x / (1 - x)).toBeCloseTo(1 / 3, 12);
    expect(answerOf("equilibrio", /how many bluffs/)).toBe("1 for 3");

    const retruco = [trucoPoints("retruco", true), trucoPoints("retruco", false)] as const;
    const accept = minimumAcceptance(retruco[0], retruco[1], trucoPoints("truco", true));
    expect(accept).toBe(4 / 5);
    expect(answerOf("equilibrio", /How often must you accept/)).toBe("80%");

    // Folding half the time is above 1/3: bluffing beats giving up, so always bluff.
    const f = bluffBreakEven(...truco);
    expect(f).toBeCloseTo(1 / 3, 12);
    expect(0.5 * truco[1] - 0.5 * truco[0]).toBeGreaterThan(-truco[2]);
    expect(answerOf("equilibrio", /refuses the truco half/)).toBe("Always bluff");
  });
});
