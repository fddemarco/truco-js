// @vitest-environment node
import { describe, expect, it } from "vitest";
import { courseProblems } from "$lib/learn/check";
import type { TablePractice } from "$lib/learn/course";
import { tileArt } from "./art";
import { BURAKO_COURSE } from "./course";
import { fit, lengthOf, rack } from "./layout";
import {
  arrange,
  bonus,
  extended,
  placeNumber,
  read,
  sortTiles,
  tiles,
  total,
  whyNot,
} from "./rules";
import type { Tile } from "./types";

describe("burako's rules for the table and the lessons", () => {
  it("counts tiles and canastas (U1.3, U10.2)", () => {
    expect(total(tiles("* 2n 1a 8r 13m 3n 7a"))).toBe(50 + 20 + 15 + 10 + 10 + 5 + 5);
    expect(bonus(arrange(tiles("3n 4n 5n 6n 7n 8n"))!)).toBe(0);
    expect(bonus(arrange(tiles("3n 4n 5n 6n 7n 8n 9n"))!)).toBe(200);
    expect(bonus(arrange(tiles("3n 4n 5n * 7n 8n 9n"))!)).toBe(100);
    expect(bonus(arrange(tiles("1n 2n 3n 4n 5n 6n 7n"))!)).toBe(200); // the two is in its place
    expect(() => tiles("14n")).toThrow();
  });

  // The same juegos as the engine's test (backend/tests/burako/test_game.py).
  it.each<[codes: string, laid: string, wild: number | null]>([
    ["5n 3n 4n", "3n 4n 5n", null],
    ["1a 3a 2a", "1a 2a 3a", null],
    ["12r 1r 13r", "12r 13r 1r", null],
    ["3n 5n *", "3n * 5n", 1],
    ["5n 6n 2r", "5n 6n 2r", 2],
    ["12r 13r *", "12r 13r *", 2],
    ["13r 1r *", "* 13r 1r", 0],
    ["2n 2n 4n", "2n 2n 4n", 1],
    ["2n 3n * 4n", "2n 3n 4n *", 3],
    ["2n 5n 6n", "5n 6n 2n", 2],
    ["7n 7a 7n", "7n 7n 7a", null],
    ["7n 7a 2r", "7n 7a 2r", 2],
    ["2n 2a 2r", "2n 2a 2r", null],
    ["2n 2a *", "2n 2a *", 2],
  ])("lays %s down as %s (U5)", (codes, laid, wild) => {
    const juego = arrange(tiles(codes))!;
    expect([juego.tiles, juego.wild]).toEqual([tiles(laid), wild]);
  });

  it.each([
    "3n 4n",
    "3n 4a 5n",
    "13n 1n 3n",
    "12n 13n 1n 3n *",
    "3n 4n 4n",
    "3n 6n *",
    "5n 6n 8n",
    "7n 8a 7r",
    "7n 7a 2r *",
    "5n 6n 2r *",
    "5n 2r *",
  ])("doesn't take %s for a juego (U5)", (codes) => {
    expect(arrange(tiles(codes))).toBeNull();
  });

  it("takes both ones of a colour, and no more tiles then", () => {
    const colour = Array.from({ length: 13 }, (_, i) => `${i + 1}n`).join(" ");
    expect(arrange(tiles(`${colour} 1n`))!.wild).toBeNull();
    expect(arrange(tiles(`${colour} *`))!.wild).toBe(13);
    expect(arrange(tiles(`${colour} 1n *`))).toBeNull();
  });

  it("adds to a juego, whose comodín moves out of the way (U5.5)", () => {
    expect(extended(tiles("5n 6n * 8n"), tiles("7n"))!.tiles).toEqual(tiles("5n 6n 7n 8n *"));
    expect(extended(tiles("2n 4n 5n"), tiles("3n"))!.wild).toBeNull();
    expect(extended(tiles("7n 7a 7r"), tiles("8n"))).toBeNull();
  });

  it("says what a comodín stands for", () => {
    const at = (codes: string) => {
      const juego = arrange(tiles(codes))!;
      return placeNumber(juego, juego.wild!);
    };
    expect([at("5n * 7n"), at("9n 9a *"), at("12r 13r *")]).toEqual([6, 9, 1]);
  });

  it("reads what the picked tiles do, and why they do nothing", () => {
    const melds = [tiles("5n 6n 7n"), tiles("8n 8a 8r"), tiles("8m 9m 10m")];
    expect(read([], melds)).toEqual({ fresh: null, onto: [], why: null });
    expect(read(tiles("8n"), melds).onto).toEqual([0, 1]);
    expect(read(tiles("*"), melds).onto).toEqual([0, 1, 2]);
    expect(read(tiles("9a 9r 9n"), melds)).toMatchObject({ fresh: { kind: "pierna" }, onto: [] });
    expect(read(tiles("13a"), melds).why).toBe("short");
    expect(whyNot(tiles("7n 7a 2r *"))).toBe("wilds");
    expect(whyNot(tiles("7n * *"))).toBe("wilds");
    expect(whyNot(tiles("7n 8a 12r"))).toBe("mixed");
    expect(whyNot(tiles("7n 7a 7r"))).toBeNull();
  });

  it("sorts a hand by colour or by number, the comodines last", () => {
    const hand = tiles("9r * 4a 9n 4n");
    expect(sortTiles(hand, "color")).toEqual(tiles("4n 9n 4a 9r *"));
    expect(sortTiles(hand, "number")).toEqual(tiles("4n 4a 9n 9r *"));
  });
});

describe("where burako's tiles lie", () => {
  it("fits any rack in its width, in more rows as it grows", () => {
    let before = 0;
    for (let count = 1; count <= 45; count++) {
      const { perRow, tile, rows } = rack(count, 350, 42, 31, 2);
      expect(perRow * rows).toBeGreaterThanOrEqual(count);
      expect(perRow * tile + (perRow - 1) * 2).toBeLessThanOrEqual(350);
      expect(rows).toBeGreaterThanOrEqual(before);
      before = rows;
    }
    expect(rack(11, 350, 42, 31, 2)).toEqual({ perRow: 6, tile: 42, rows: 2 });
  });

  it("makes the juegos of a side as big as they fit", () => {
    const few = [lengthOf("escalera", 3)];
    const many = Array.from({ length: 12 }, () => lengthOf("escalera", 6));
    expect(fit(few, 350, 150, 34)).toBe(34);
    const small = fit(many, 350, 150, 34);
    expect(small).toBeLessThan(34);
    expect(small).toBeGreaterThan(11);
    expect(lengthOf("pierna", 7)).toBeLessThan(lengthOf("escalera", 7));
  });

  it("draws every tile, and its back", () => {
    for (const tile of [...tiles("1n 2a 10r 13m *"), null] as (Tile | null)[])
      expect(tileArt(tile)).toContain("<");
    expect(tileArt(tiles("13m")[0])).toContain("13");
  });
});

describe("burako's course", () => {
  it("holds together", () => {
    expect(courseProblems(BURAKO_COURSE)).toEqual([]);
    expect(BURAKO_COURSE.levels.map((x) => x.id)).toEqual(["juegos", "turno", "cierre"]);
  });

  it("has the answers its explanations give", () => {
    const answers = BURAKO_COURSE.levels.map((level) =>
      level.steps.map((s) => (s.kind === "info" ? null : s.answer)),
    );
    expect(answers).toEqual([
      [null, null, 0, null, 2, null, 1, null, 1],
      [null, null, 1, null, 2, null],
      [null, null, 2, null, 45, 330, null],
    ]);
  });

  it("practises one on one against a fácil bot", () => {
    const practice = BURAKO_COURSE.levels[0].practice as TablePractice;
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
