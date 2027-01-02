import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { goto } = vi.hoisted(() => ({ goto: vi.fn() }));
vi.mock("$app/navigation", async () => ({
  goto,
  pushState: (await import("$lib/setup/testNav.svelte")).pushState,
}));
vi.mock("$app/state", async () => ({ page: (await import("$lib/setup/testNav.svelte")).page }));

import { progressOf, resetProgress } from "$lib/learn/progress.svelte";
import { resetNav } from "$lib/setup/testNav.svelte";
import { targetsOf, type Options, type Source } from "./game";
import { movesOf } from "./coach";
import { LessonSession } from "./lesson.svelte";
import { lessonOf } from "./lessons";
import { layoutOf } from "./layout";
import { loadGame, statsOf } from "./records";
import { newGame, SolitaireSession } from "./session.svelte";
import SolitaireHome from "./SolitaireHome.svelte";
import SolitaireTable from "./SolitaireTable.svelte";

const ONE: Options = { draw: 1 };
const line = () => screen.getByTestId("line").textContent?.trim();
const status = () => screen.getByTestId("status").textContent?.trim();
const cardEl = (card: number) => document.querySelector(`[data-card="${card}"]`)!;

function open() {
  const game = new SolitaireSession();
  render(SolitaireTable, { game });
  return game;
}

/** Turns the stock or taps cards by the hints until a card can be moved to a column. */
function untilColumnMove(game: SolitaireSession): { source: Source; column: number } {
  for (let i = 0; i < 100; i++) {
    game.askHint();
    if (game.hint?.kind !== "move") throw new Error("no way from here");
    const { move } = game.hint;
    if (move.kind === "move" && move.target.to === "column")
      return { source: move.source, column: move.target.column };
    game.play(move);
  }
  throw new Error("no such move");
}

vi.mock("$lib/audio.svelte", () => ({ play: vi.fn() }));

beforeEach(() => {
  localStorage.clear();
  resetNav();
  resetProgress("solitaire");
  goto.mockClear();
});

describe("the solitaire's table", () => {
  it("draws the whole deck, and says each face-up card aloud", () => {
    const game = open();
    expect(document.querySelectorAll("[data-card]")).toHaveLength(48);
    expect(screen.getAllByRole("button", { name: /^\d+ de / })).toHaveLength(7);
    expect(screen.getByTestId("stock").textContent?.trim()).toBe("20");
    expect(status()).toBe("0:00 · 0 jugadas");
    expect(game.count).toBe(0);
  });

  it("turns the stock with a click or the space bar, and undoes it", async () => {
    open();
    await fireEvent.click(screen.getByTestId("stock"));
    await fireEvent.keyDown(document.body, { key: " " });
    expect(status()).toBe("0:00 · 2 jugadas");
    await fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    await fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    expect(status()).toBe("0:00 · 0 jugadas");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Deshacer" }).disabled).toBe(true);
  });

  it("shows the hint in words and on the felt", async () => {
    open();
    await fireEvent.click(screen.getByRole("button", { name: "Pista" }));
    expect(line()).toMatch(/^(Llevá el \d+ de|Da vuelta el)/);
    expect(screen.getAllByTestId("lit")).toHaveLength(1);
  });

  it("drags a card to the column it is dropped on", async () => {
    const game = open();
    const { source, column } = untilColumnMove(game);
    const { state } = game;
    const at = layoutOf(state, { width: 960, height: 640 });
    const card =
      source.from === "column"
        ? state.columns[source.column].cards[source.index]
        : state.waste[state.waste.length - 1];
    const from = at.cards.get(card)!;
    const last = state.columns[column].cards.at(-1);
    const to = last === undefined ? at.columns[column] : at.cards.get(last)!;
    await waitFor(() => expect(cardEl(card).classList).toContain("playable"));
    await fireEvent.pointerDown(cardEl(card), { clientX: from.x, clientY: from.y });
    await fireEvent.pointerMove(window, { clientX: to.x, clientY: to.y });
    expect(cardEl(card).classList).toContain("held");
    expect(screen.getAllByTestId("lit")).toHaveLength(targetsOf(state, source).length);
    await fireEvent.pointerUp(window);
    await fireEvent.click(cardEl(card)); // the browser's click after the drag isn't a tap
    expect(game.count).toBe(loadGame()?.moves.length);
    expect(game.state.columns[column].cards).toContain(card);
  });

  it("puts a card dropped on nothing back, and shakes one with nowhere to go", async () => {
    const game = open();
    const lone = game.state.columns.findIndex(
      (c, column) =>
        !targetsOf(game.state, { from: "column", column, index: c.cards.length - 1 }).length,
    );
    const card = game.state.columns[lone].cards.at(-1)!;
    await fireEvent.pointerDown(cardEl(card), { clientX: 0, clientY: 0 });
    await fireEvent.pointerMove(window, { clientX: 40, clientY: 40 });
    await fireEvent.pointerUp(window);
    await fireEvent.click(cardEl(card));
    expect(game.count).toBe(0);
    await fireEvent.click(cardEl(card));
    expect(game.count).toBe(0);
    expect(cardEl(card).querySelector(".refused")).toBeTruthy();
  });

  it("says when nothing useful is left", async () => {
    // Played without a thought: whatever turns a card over or empties the waste, as it comes.
    for (let seed = 0; seed < 60; seed++) {
      newGame({ draw: 3 }, seed);
      const game = new SolitaireSession();
      const uncover = () =>
        game.state.columns.some(
          ({ down }, column) => down > 0 && game.tap({ from: "column", column, index: down }),
        );
      for (let i = 0; i < 200 && !game.stuck && !game.won; i++)
        if (!uncover() && !game.tap({ from: "waste" })) game.turn();
      if (!game.stuck) continue;
      render(SolitaireTable, { game });
      expect(line()).toMatch(/^No queda ninguna jugada útil/);
      return;
    }
    throw new Error("no deal got stuck");
  });

  it("wins, says how it went and deals another", async () => {
    const game = open();
    for (let i = 0; i < 500 && !game.won; i++) {
      game.askHint();
      if (game.hint?.kind === "move") game.play(game.hint.move);
    }
    expect(await screen.findByRole("dialog", { name: "¡Te salió!" })).toBeTruthy();
    expect(screen.getByText("Ganaste 1 de 1")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Otra partida" }));
    expect(screen.queryByTestId("won")).toBeNull();
    expect(game.count).toBe(0);
    expect(statsOf(ONE)).toMatchObject({ played: 1, won: 1 });
  });

  it("sets up a new game over the table, or starts this one over", async () => {
    const game = open();
    const start = game.state;
    await fireEvent.click(screen.getByTestId("stock"));
    await fireEvent.click(screen.getByRole("button", { name: "Nueva" }));
    await fireEvent.click(screen.getByRole("button", { name: "Volver a empezar esta" }));
    expect(game.state).toEqual(start);
    await fireEvent.keyDown(document.body, { key: "n" });
    await fireEvent.click(screen.getByRole("radio", { name: "de a tres" }));
    await fireEvent.click(screen.getByRole("button", { name: "Repartir" }));
    expect(game.options).toEqual({ draw: 3 });
    expect(document.querySelectorAll("[data-card]")).toHaveLength(48);
  });
});

describe("a lesson at the table", () => {
  const open = (id: string) => {
    const game = new LessonSession(lessonOf(id)!);
    const onReplay = vi.fn();
    render(SolitaireTable, { game, onReplay });
    return { game, onReplay };
  };
  /** Does what the coach's hint says. */
  const follow = async (game: LessonSession) => {
    await fireEvent.click(screen.getByRole("button", { name: "Pista" }));
    if (game.hint?.kind !== "move") throw new Error("no way from here");
    game.play(game.hint.move);
  };

  it("asks for each thing in turn, and goes on to the next level", async () => {
    const { game } = open("columns");
    for (let i = 0; i < 20 && !game.finished; i++) {
      await vi.waitFor(() => expect(line()).toBe(game.says));
      await follow(game);
    }
    expect(game.finished).toBe(true);
    const next = await screen.findByTestId("lesson-next");
    expect(next.getAttribute("href")).toBe("/solitaire/learn/piles-and-stock");
    // Every task took a hint.
    expect(progressOf("solitaire").columns).toEqual({ correct: 0, total: 4 });
    // The game can go on, with its hints.
    await follow(game);
    expect(game.count).toBeGreaterThan(4);
  });

  it("gives its stars to who plays without hints", () => {
    const { game } = open("piles-and-stock");
    for (let i = 0; i < 20 && !game.finished; i++)
      if (game.advice && game.advice.kind !== "lost") game.play(game.advice.move);
    expect(progressOf("solitaire")["piles-and-stock"]).toEqual({ correct: 4, total: 4 });
  });

  it("says why a card has nowhere to go", async () => {
    const { game } = open("columns");
    const column = game.state.columns.findIndex(
      (c, i) =>
        !targetsOf(game.state, { from: "column", column: i, index: c.cards.length - 1 }).length,
    );
    await fireEvent.click(cardEl(game.state.columns[column].cards.at(-1)!));
    expect(line()).toMatch(/necesita/);
    expect(game.count).toBe(0);
  });

  it("leaves the game and the records of the player alone, and starts over", async () => {
    new SolitaireSession().turn();
    const saved = loadGame();
    const { game, onReplay } = open("choose");
    game.play(movesOf(game.state).find((m) => game.task.by(game.state, m))!);
    await vi.waitFor(() => expect(line()).toMatch(/^Ahora es toda tuya/)); // and no move is named
    for (let i = 0; i < 300 && !game.won; i++)
      if (game.advice && game.advice.kind !== "lost") game.play(game.advice.move);
    expect(game.won).toBe(true);
    expect(loadGame()).toEqual(saved);
    expect(statsOf(ONE)).toMatchObject({ played: 1, won: 0 });
    await vi.waitFor(() => expect(line()).toMatch(/^¡Te salió!/));
    expect(screen.queryByTestId("won")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Repetir" }));
    expect(onReplay).toHaveBeenCalled();
  });
});

describe("the solitaire's home", () => {
  it("plays, and goes on with a game left half way", () => {
    const { unmount } = render(SolitaireHome);
    expect(screen.getByRole("link", { name: /^Jugar/ }).getAttribute("href")).toBe(
      "/solitaire/play",
    );
    expect(screen.queryByTestId("records")).toBeNull();
    unmount();
    new SolitaireSession().turn();
    render(SolitaireHome);
    expect(screen.getByRole("link", { name: /^Seguir la partida/ })).toBeTruthy();
    expect(screen.getByTestId("records").textContent?.trim()).toBe("Ganaste 0 de 1");
  });

  it("deals a new game with its options", async () => {
    render(SolitaireHome);
    await fireEvent.click(screen.getByRole("button", { name: /^Partida nueva/ }));
    await fireEvent.click(screen.getByRole("radio", { name: "de a tres" }));
    await fireEvent.click(screen.getByRole("button", { name: "Repartir" }));
    expect(goto).toHaveBeenCalledWith("/solitaire/play", { replaceState: true });
    expect(loadGame()?.options).toEqual({ draw: 3 });
  });
});
