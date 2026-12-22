import { describe, expect, it } from "vitest";
import { CENTRE as C } from "./board";
import { board, word } from "./course";
import { Tray } from "./tray.svelte";

const empty = board();
const letters = (t: Tray) => t.slots.map((s) => s.letter).join("");
const down = (t: Tray) => t.down.map((d) => `${d.letter}${d.row},${d.col}`).join(" ");
function tray(rack: string, rows = empty) {
  const t = new Tray();
  t.sync(0, rack.split(""), rows);
  return t;
}
const type = (t: Tray, text: string) => text.split("").map((x) => t.type(x));

describe("the rack and the tiles put down", () => {
  it("types a word from the sun, a comodín for a letter it lacks", () => {
    const t = tray("SLAR?");
    expect(type(t, "SOL")).toEqual([true, true, true]);
    expect(down(t)).toBe(`S${C},${C} O${C},${C + 1} L${C},${C + 2}`);
    expect(t.down[1].comodin).toBe(true);
    expect(t.type("Z")).toBe(false);
    expect(t.cursor).toEqual({ row: C, col: C + 3, down: false });
  });

  it("skips the tiles on the board, and stops at the edge", () => {
    const t = tray("TRO", board(word("SOLAR", C, C - 2)));
    t.point(C - 1, C - 1);
    expect(t.cursor?.down).toBe(true); // over a tile: down through it
    type(t, "TRO");
    expect(down(t)).toBe(`T${C - 1},${C - 1} R${C + 1},${C - 1} O${C + 2},${C - 1}`);
    const edge = tray("SOL");
    edge.point(0, 12);
    edge.type("S");
    expect(edge.cursor).toBeNull();
  });

  it("turns the cursor on a second tap, and with the arrows before moving", () => {
    const t = tray("SOL");
    t.arrow(0, 1);
    expect(t.cursor).toEqual({ row: C, col: C, down: false });
    t.point(C, C);
    expect(t.cursor?.down).toBe(true);
    t.arrow(0, 1);
    expect(t.cursor).toEqual({ row: C, col: C, down: false });
    t.arrow(0, 1);
    expect(t.cursor?.col).toBe(C + 1);
  });

  it("takes back the last tile, one, or all of them", () => {
    const t = tray("SOLAR");
    type(t, "SOLA");
    t.undo();
    expect(t.cursor).toMatchObject({ row: C, col: C + 3 });
    expect(t.down).toHaveLength(3);
    t.take(t.down[0].id);
    expect(t.down).toHaveLength(2);
    t.clear();
    expect(t.down).toHaveLength(0);
    expect(letters(t)).toBe("SOLAR");
  });

  it("moves a tile already down, and never onto another", () => {
    const t = tray("SOL");
    type(t, "SO");
    const [s, o] = t.down;
    t.put(s.id, o.row, o.col, "S");
    expect(t.down).toHaveLength(2);
    expect(t.down[0].col).toBe(C);
    t.put(s.id, 0, 0, "S");
    expect(t.down.find((d) => d.id === s.id)).toMatchObject({ row: 0, col: 0 });
  });

  it("keeps the player's order when the server's rack changes", () => {
    const t = tray("SOLARDE");
    t.move(t.slots[6].id, 0); // E first
    expect(letters(t)).toBe("ESOLARD");
    type(t, "SOL");
    const played = board(word("SOL", C, C));
    t.sync(0, "ARDESMN".split(""), played); // an S was drawn again
    expect(t.down).toHaveLength(0);
    expect([...letters(t)].sort().join("")).toBe("ADEMNRS");
    expect(letters(t).startsWith("E")).toBe(true);
    expect(letters(t).endsWith("MN")).toBe(true);
  });

  it("gives back a tile whose square someone else took", () => {
    const t = tray("SOL");
    type(t, "SOL");
    t.sync(0, "SOL".split(""), board(word("A", C, C + 1)));
    expect(t.down.map((d) => d.letter)).toEqual(["S", "L"]);
  });

  it("starts over for another seat of this device", () => {
    const t = tray("SOL");
    type(t, "SO");
    t.sync(1, "SOLA".split(""), empty);
    expect(t.down).toHaveLength(0);
    expect(letters(t)).toBe("SOLA");
  });

  it("shuffles without losing a tile", () => {
    const t = tray("SOLAR");
    t.shuffle(() => 0);
    expect(letters(t)).not.toBe("SOLAR");
    expect([...letters(t)].sort().join("")).toBe("ALORS");
  });
});
