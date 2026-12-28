// @vitest-environment node
import { describe, expect, it } from "vitest";
import { THUMBS } from "./thumbs";
import {
  bluffBreakEven,
  breakEven,
  partidoChance,
  pHandHasAtLeast,
  posteriorAfterCanto,
  pTantoAtLeast,
  rank,
  singBreakEven,
  tantoDistribution,
  TRUCO_LADDER,
  trucoPoints,
  DECK,
} from "./truco";

const dist = tantoDistribution();
const atLeast = (tanto: number) => pTantoAtLeast(dist, tanto);
const asPie = (tanto: number) => 1 - atLeast(tanto);
const asMano = (tanto: number) => asPie(tanto + 1);
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
/** How far an estimate may be from the exact chance: 3.5 points of a hundred. */
const near = (estimate: number, exact: number, what: string) =>
  expect(Math.abs(estimate - exact), `${what}: ${estimate} for ${exact}`).toBeLessThan(0.035);

/** Every number said in bold is the one checked below. */
const bold = (name: string) =>
  [...THUMBS.find((t) => t.name.en === name)!.text.en.matchAll(/\*\*(\d+)%\*\*/g)].map(
    (m) => Number(m[1]) / 100,
  );

describe("quick counts, against the exact odds", () => {
  it("adds 6% per point of tanto up to 27 and 3% after it", () => {
    const [step, late] = bold("Winning the envido");
    for (const t of range(22, 27)) near(0.5 + step * (t - 22), asMano(t), `${t} as mano`);
    for (const t of range(27, 32)) near(0.83 + late * (t - 27), asMano(t), `${t} as mano`);
    // One point less as pie is exact, not an estimate.
    for (const t of range(21, 33)) expect(asPie(t)).toBeCloseTo(asMano(t - 1), 12);
  });

  it("counts against three rivals", () => {
    const [step] = bold("Winning the envido against three");
    for (const t of range(28, 33)) near(0.57 + step * (t - 28), asPie(t) ** 3, `${t}`);
  });

  it("counts against someone who sang", () => {
    const [step] = bold("Beating the one who sang envido");
    const sang = posteriorAfterCanto(dist, 27, 0.1);
    for (const t of range(27, 30)) {
      const wins = [...sang].reduce((p, [k, v]) => (k <= t ? p + v : p), 0);
      near(0.47 + step * (t - 27), wins, `${t}`);
    }
  });

  it("counts the hands that reach a tanto", () => {
    const [step] = bold("Someone having a tanto");
    for (const t of range(20, 27)) near(0.6 - step * (t - 20), atLeast(t), `${t}`);
  });

  it("counts the cards that would do", () => {
    const [step] = bold("Being dealt a good card");
    for (const k of range(1, 5)) {
      const wanted = new Set([...DECK].sort((a, b) => rank(b) - rank(a)).slice(0, k));
      near(
        step * k,
        pHandHasAtLeast((c) => wanted.has(c), 1),
        `${k} cards`,
      );
    }
  });

  it("divides 100 for the truco's cantos, exactly", () => {
    for (const [i, call] of TRUCO_LADDER.entries()) {
      const [q, n] = [trucoPoints(call, true), trucoPoints(call, false)];
      expect(breakEven(q, n)).toBeCloseTo(1 / (2 * q), 12);
      expect(bluffBreakEven(q, n, i + 1)).toBeCloseTo(1 / (q + n), 12);
    }
  });

  it("asks for less chance the more the rival backs down", () => {
    const [step] = bold("Singing truco with something");
    for (const f of [0, 0.05, 0.1, 0.15, 0.2])
      near(0.5 - (step * f) / 0.1, singBreakEven(f, 2, 1, 1), `${f}`);
  });

  it("adds up a lead", () => {
    const [start, middle] = bold("Winning the partido");
    for (const lead of range(0, 5)) {
      near(0.5 + start * lead, partidoChance(lead, 0), `${lead} to 0`);
      near(0.5 + middle * lead, partidoChance(15 + lead, 15), `${15 + lead} to 15`);
    }
  });

  it("puts each chart under one count at most", () => {
    const stats = THUMBS.flatMap((thumb) => thumb.stats);
    expect(new Set(stats).size).toBe(stats.length);
  });
});
