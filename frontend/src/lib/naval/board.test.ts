// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  cellAt,
  cellName,
  cellNamed,
  cellsOf,
  drawFleet,
  fits,
  FLEETS,
  halo,
  moved,
  nudged,
  onBoard,
  turned,
} from "./board";
import type { Ship, ShipKind } from "./types";

const ship = (kind: ShipKind, at: string, down = false): Ship => ({
  kind,
  cell: cellNamed(at),
  down,
});
const names = (cells: readonly number[]) => cells.map(cellName);

describe("the board", () => {
  it("names its cells by row and column (N3.2)", () => {
    expect([0, 9, 10, 16, 99].map(cellName)).toEqual(["A1", "A10", "B1", "B7", "J10"]);
    for (let cell = 0; cell < 100; cell++) expect(cellNamed(cellName(cell))).toBe(cell);
    expect([cellAt(1, 6), cellAt(-1, 0), cellAt(0, 10)]).toEqual([16, null, null]);
  });

  it("lays a ship across or down (N2.2)", () => {
    expect(names(cellsOf(ship("cruiser", "B7")))).toEqual(["B7", "B8", "B9"]);
    expect(names(cellsOf(ship("cruiser", "B7", true)))).toEqual(["B7", "C7", "D7"]);
  });

  it("knows the cells around a ship, corners too, and no others", () => {
    expect(names(halo([cellNamed("A1")])).sort()).toEqual(["A2", "B1", "B2"]);
    expect(halo(cellsOf(ship("destroyer", "E5")))).toHaveLength(10);
    // The end of a row doesn't touch the start of the next.
    expect(names(halo([cellNamed("A10")])).sort()).toEqual(["A9", "B10", "B9"]);
  });
});

describe("placing a ship", () => {
  const others = [ship("battleship", "C3")];

  it("keeps water between ships, unless they may touch (N2.3, N2.4)", () => {
    expect(fits(ship("cruiser", "D7"), others, false)).toBe(false);
    expect(fits(ship("cruiser", "D7"), others, true)).toBe(true);
    expect(fits(ship("cruiser", "A6", true), others, true)).toBe(false);
    expect(fits(ship("cruiser", "E3"), others, false)).toBe(true);
  });

  it("keeps it whole on the board", () => {
    expect(onBoard("carrier", false, 4, 9)).toEqual(ship("carrier", "E6"));
    expect(onBoard("carrier", true, 12, -3)).toEqual(ship("carrier", "F1", true));
  });

  it("goes to the nearest place it fits, if there is one near enough", () => {
    const fleet = [...others, ship("destroyer", "J1")];
    expect(moved(fleet, 1, ship("destroyer", "D4"), false)?.[1]).toEqual(ship("destroyer", "E4"));
    expect(moved(fleet, 1, ship("destroyer", "C4"), false, 1)).toBeNull();
    expect(moved(fleet, 1, ship("destroyer", "H8"), false)).toEqual([
      others[0],
      ship("destroyer", "H8"),
    ]);
  });

  it("turns around the cell touched, and back", () => {
    const fleet = [ship("cruiser", "E4")];
    const down = turned(fleet, 0, cellNamed("E5"), false)!;
    expect(down[0]).toEqual(ship("cruiser", "D5", true));
    expect(turned(down, 0, cellNamed("E5"), false)).toEqual(fleet);
  });

  it("steps with the arrows, over a ship in the way, and stops at the edge", () => {
    const fleet = [...others, ship("destroyer", "A4")];
    expect(nudged(fleet, 1, [1, 0], false)?.[1]).toEqual(ship("destroyer", "E4"));
    expect(nudged(fleet, 1, [0, -1], false)?.[1]).toEqual(ship("destroyer", "A3"));
    expect(nudged(fleet, 1, [-1, 0], false)).toBeNull();
  });
});

describe("a fleet at random", () => {
  it("has every ship, each where it may be", () => {
    for (const kinds of [FLEETS.classic, FLEETS.notebook])
      for (const touching of [false, true]) {
        const ships = drawFleet(kinds, touching);
        expect(ships.map((s) => s.kind)).toEqual(kinds);
        ships.forEach((s, i) => expect(fits(s, ships.slice(i + 1), touching)).toBe(true));
      }
  });
});
