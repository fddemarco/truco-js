// @vitest-environment node
import { describe, expect, it } from "vitest";
import { INTERMEDIATE } from "./intermediate";
import { acceptValue, breakEven, singBreakEven, singValue, trucoPoints } from "./truco";

const Q = trucoPoints("truco", true);
const N = trucoPoints("truco", false);
/** What the mano is worth before anyone sings truco. */
const B = 1;

function answerOf(level: string, prompt: RegExp): string {
  for (const step of INTERMEDIATE.find((l) => l.id === level)!.steps)
    if (step.kind === "choice" && prompt.test(step.prompt.en)) return step.options![step.answer].en;
  throw new Error(`no such question: ${prompt}`);
}

describe("intermediate lessons: the numbers they teach", () => {
  it("counts four trucos answered", () => {
    expect(4 * -N).toBe(-4);
    expect(1 * Q - 3 * Q).toBe(-4);
    expect(breakEven(Q, N)).toBe(1 / 4);
  });

  it("counts four trucos sung to someone who always accepts", () => {
    expect([3 * B - 1 * B, 3 * Q - 1 * Q]).toEqual([2, 4]);
    expect([1 * B - 3 * B, 1 * Q - 3 * Q]).toEqual([-2, -4]);
    expect(singBreakEven(0, Q, N, B)).toBe(1 / 2);
  });

  it("asks for a different chance on each side of the same 40%", () => {
    const p = 0.4;
    expect(acceptValue(p, B)).toBeCloseTo(-0.2, 12);
    expect(singValue(0, p, Q, N)).toBeCloseTo(-0.4, 12);
    expect(answerOf("apuestas", /Do you sing truco/)).toBe("No");
    expect(acceptValue(p, Q)).toBeGreaterThan(-N);
    expect(answerOf("apuestas", /Do you accept/)).toBe("Yes");
  });

  it("counts three bluffs", () => {
    expect(3 * -B).toBe(-3);
    expect(1 * N - 2 * Q).toBe(-3);
  });
});
