// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { DOMINO_COURSE } from "./course";
import { cierre, dominoPoints, endsAfter, endsOf, fits, salidaOf, tiles, unseen } from "./rules";

describe("dominó rules for the lessons", () => {
  it("opens with the highest double, else the highest tile (D4.1)", () => {
    expect(salidaOf(tiles("65 11 00"))).toEqual({ a: 1, b: 1 });
    expect(salidaOf(tiles("64 65 10"))).toEqual({ a: 6, b: 5 });
  });

  it("joins a tile at either end by the same number (D5.1)", () => {
    const line = tiles("36 64");
    expect(endsOf(line)).toEqual([3, 4]);
    expect(fits(tiles("13")[0], line)).toBe(true);
    expect(fits(tiles("60")[0], line)).toBe(false);
    expect(endsAfter(line, tiles("13")[0], "left")).toEqual([1, 4]);
    expect(endsAfter(line, tiles("45")[0], "right")).toEqual([3, 5]);
    expect(() => endsAfter(line, tiles("60")[0], "left")).toThrow();
    expect(() => tiles("7")).toThrow();
  });

  it("scores a dominó and a cierre, a tie scoring nothing (D6.4, D7)", () => {
    expect(dominoPoints([tiles("53"), tiles("66 00")])).toBe(20);
    expect(cierre([tiles("55"), tiles("21"), tiles("43")])).toEqual({ winner: 1, points: 11 });
    expect(cierre([tiles("21"), tiles("30")])).toBeNull();
    expect(unseen(5, tiles("55 54 21"))).toBe(5);
  });
});

describe("dominó course", () => {
  it("holds together", () => {
    expect(courseProblems(DOMINO_COURSE)).toEqual([]);
    expect(DOMINO_COURSE.levels.map((x) => x.id)).toEqual([
      "unir-fichas",
      "domino-o-cierre",
      "con-cabeza",
    ]);
  });

  it("has the answers its explanations give", () => {
    const answers = DOMINO_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, 9, 1, 1, null, 0, null],
      [null, 21, null, 0, 5, 3, 15],
      [null, 0, 1, 2, 0, null],
    ]);
  });

  it("draws lines whose tiles match", () => {
    type Row = { line?: { a: number; b: number }[] };
    const rows = DOMINO_COURSE.levels.flatMap((level) =>
      level.steps.flatMap((s) => (s.figure?.props.rows ?? []) as Row[]),
    );
    const lines = rows.flatMap((r) => (r.line ? [r.line] : []));
    expect(lines.length).toBeGreaterThan(4);
    for (const line of lines) line.slice(1).forEach((tile, i) => expect(tile.a).toBe(line[i].b));
  });

  it("practises one on one against a fácil bot", () => {
    const practice = DOMINO_COURSE.levels[0].practice as TablePractice;
    expect(practice.body({ name: "Ana", character: null })).toMatchObject({
      format: "mano_a_mano",
      assisted: true,
      seats: [
        { kind: "human", name: "Ana" },
        { kind: "bot", level: "facil" },
      ],
    });
  });
});
