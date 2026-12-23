import { fireEvent, render, screen } from "@testing-library/svelte";
import { createRawSnippet, tick } from "svelte";
import { describe, expect, it, vi } from "vitest";
import Board from "./Board.svelte";
import { cellAt, cellName, cellNamed, CELLS, isDark, turnedCell } from "./cells";

const c = (name: string) => cellNamed(name)!;
const classes = (el: Element | null) => [...(el?.classList ?? [])];
type Man = { id: string; cell: number; ink: string };
const piece = createRawSnippet<[Man]>((p) => ({ render: () => `<b>${p().ink}</b>` }));
const men = (...at: string[]): Man[] =>
  at.map((name, i) => ({ id: `m${i}`, cell: c(name), ink: "x" }));

function open(props: Record<string, unknown> = {}) {
  const made = render(
    Board as never,
    { pieces: men("e2"), piece, name: "Tablero", ...props } as never,
  );
  const board = made.container.querySelector<HTMLElement>(".board")!;
  // A board of 800 px at the window's corner: a cell is 100 px.
  board.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 800 }) as DOMRect;
  return { ...made, board };
}
const at = (name: string, flipped = false) => {
  const place = turnedCell(c(name), flipped);
  return { clientX: (place % 8) * 100 + 50, clientY: Math.floor(place / 8) * 100 + 50 };
};
function pointer(el: Element, type: string, where: { clientX: number; clientY: number }) {
  const e = new MouseEvent(type, { bubbles: true, button: 0, ...where });
  return fireEvent(el, Object.assign(e, { pointerId: 1, isPrimary: true }));
}

describe("the cells", () => {
  it("go row by row from a8 to h1, with a1 dark", () => {
    expect([0, 7, 56, 63].map(cellName)).toEqual(["a8", "h8", "a1", "h1"]);
    expect(Array.from({ length: CELLS }, (_, i) => cellNamed(cellName(i)))).toEqual([
      ...Array(CELLS).keys(),
    ]);
    expect([isDark(c("a1")), isDark(c("h1")), isDark(c("e4"))]).toEqual([true, false, false]);
    expect([cellNamed("i1"), cellNamed("a9"), cellAt(8, 0), cellAt(0, -1)]).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
  it("turn for the other player", () => {
    expect(turnedCell(c("a8"), true)).toBe(c("h1"));
  });
});

describe("the board", () => {
  it("answers a tap on any cell and says each one's name", async () => {
    const onpick = vi.fn();
    open({ onpick, label: (cell: number) => `casilla ${cellName(cell)}` });
    await fireEvent.click(screen.getByRole("button", { name: "casilla d5" }));
    expect(onpick).toHaveBeenCalledWith(c("d5"));
  });

  it("combines the marks of a cell", () => {
    const { container } = open({ marks: { last: [c("e2"), c("e4")], selected: [c("e2")] } });
    expect(classes(container.querySelector(`[data-cell="${c("e2")}"]`))).toEqual(
      expect.arrayContaining(["last", "selected"]),
    );
    expect(classes(container.querySelector(`[data-cell="${c("e4")}"]`))).not.toEqual(
      expect.arrayContaining(["selected"]),
    );
  });

  it.each([false, true])("drags a piece to another cell (flipped: %s)", async (flipped) => {
    const [ondrop, onpick, onlift] = [vi.fn(), vi.fn(), vi.fn()];
    const { board, container } = open({ flipped, ondrop, onpick, onlift, movable: () => true });
    await pointer(board, "pointerdown", at("e2", flipped));
    await pointer(board, "pointermove", at("e3", flipped));
    expect(onlift).toHaveBeenCalledWith(c("e2"));
    expect(classes(container.querySelector(".piece"))).toEqual(expect.arrayContaining(["held"]));
    await pointer(board, "pointerup", at("e4", flipped));
    expect(ondrop).toHaveBeenCalledWith(c("e2"), c("e4"));
    await vi.waitFor(() =>
      expect(classes(container.querySelector(".piece"))).not.toEqual(
        expect.arrayContaining(["held"]),
      ),
    );
    // The click the browser sends after a drag isn't a tap.
    await fireEvent.click(container.querySelector(`[data-cell="${c("e4")}"]`)!);
    expect(onpick).not.toHaveBeenCalled();
  });

  it("holds a dropped piece until the move is answered", async () => {
    let answer = () => {};
    const ondrop = () => new Promise<void>((done) => (answer = done));
    const { board, container } = open({ ondrop, movable: () => true });
    await pointer(board, "pointerdown", at("e2"));
    await pointer(board, "pointermove", at("e4"));
    await pointer(board, "pointerup", at("e4"));
    expect(classes(container.querySelector(".piece"))).toEqual(expect.arrayContaining(["held"]));
    answer();
    await vi.waitFor(() =>
      expect(classes(container.querySelector(".piece"))).not.toEqual(
        expect.arrayContaining(["held"]),
      ),
    );
  });

  it("doesn't drag what can't move, nor drop a piece on its own cell", async () => {
    const ondrop = vi.fn();
    const { board } = open({ ondrop, movable: (cell: number) => cell === c("e2") });
    await pointer(board, "pointerdown", at("d2"));
    await pointer(board, "pointermove", at("d4"));
    await pointer(board, "pointerup", at("d4"));
    await pointer(board, "pointerdown", at("e2"));
    await pointer(board, "pointermove", at("e4"));
    await pointer(board, "pointerup", at("e2"));
    expect(ondrop).not.toHaveBeenCalled();
  });

  it("moves with the arrows, as it is seen", async () => {
    const { container } = open({ flipped: true });
    const press = (key: string) =>
      fireEvent.keyDown(document.activeElement ?? document.body, { key });
    await press("ArrowUp"); // comes to the board
    expect(document.activeElement).toBe(container.querySelector(`[data-cell="${c("e2")}"]`));
    await press("ArrowUp");
    await tick();
    expect(document.activeElement).toBe(container.querySelector(`[data-cell="${c("e1")}"]`));
  });

  it("is only a picture when still", () => {
    open({ still: true });
    expect(screen.queryAllByRole("button")).toEqual([]);
    screen.getByRole("img", { name: "Tablero" });
  });
});
