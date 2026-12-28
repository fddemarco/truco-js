// @vitest-environment node
import { describe, expect, it } from "vitest";
import { alphabet, CENTRE as C, count, SIZE, SQUARES } from "./board";
import { board, word } from "./course";

const empty = board();
const solar = board(word("SOLAR", C, C - 2));
const why = (rows: string[], ...placed: ReturnType<typeof word>) => {
  const made = count(rows, placed, "es");
  return made && !made.ok ? made.reason : null;
};

describe("the board", () => {
  it("turns around the sun like a pinwheel (P3)", () => {
    const turned = SQUARES.map((line, row) =>
      line
        .split("")
        .map((_, col) => SQUARES[SIZE - 1 - col][row])
        .join(""),
    );
    expect(turned).toEqual(SQUARES);
    expect(SQUARES[C][C]).toBe("D");
  });

  it("offers a comodín the language's own letters (P1.4, P1.5)", () => {
    expect(alphabet("es")).toContain("Ñ");
    expect(alphabet("es")).toContain("K");
    expect(alphabet("en")).not.toContain("Ñ");
    expect(alphabet("en")).toHaveLength(26);
  });
});

describe("a play being made", () => {
  it("says why it can't lie there (P4.1 to P4.3)", () => {
    expect(count(empty, [], "es")).toBeNull();
    expect(why(empty, ...word("SOL", C - 1, C))).toBe("centre");
    expect(why(empty, ...word("S L", C, C))).toBe("gap");
    expect(why(empty, ...word("SO", C, C), ...word("L", C + 1, C + 2))).toBe("line");
    expect(why(empty, ...word("S", C, C))).toBe("short");
    expect(why(solar, ...word("SOL", 0, 0))).toBe("touch");
    expect(why(solar, ...word("ES", C, C + 3))).toBeNull();
  });

  it("counts every word it makes, squares only under new tiles (P6)", () => {
    // The sun is under SOLAR already: it doesn't double SOLARES.
    expect(count(solar, word("ES", C, C + 3), "es")).toEqual({
      ok: true,
      words: [{ word: "SOLARES", points: 7 }],
      points: 7,
      full: false,
    });
    // One tile that reads both ways.
    const two = board(word("SOL", C, C), word("LA", C, C + 2, true));
    expect(count(two, word("S", C + 1, C + 3), "es")).toMatchObject({
      words: [{ word: "AS" }],
    });
  });

  it("counts a comodín as nothing, on the board too (P1.5)", () => {
    expect(count(empty, word("SoL", C, C - 1), "es")).toMatchObject({ points: 4 });
    const wild = board(word("SOLaR", C, C - 2));
    expect(count(wild, word("ES", C, C + 3), "es")).toMatchObject({ points: 6 });
  });

  it("adds 40 for all seven tiles (P6.4)", () => {
    expect(count(empty, word("CENTRAL", C, C - 3), "es")).toMatchObject({ points: 56, full: true });
  });
});
