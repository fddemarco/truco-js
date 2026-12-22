import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setLocale } from "$lib/i18n.svelte";
import { resetNav } from "$lib/setup/testNav.svelte";
import { freePairs, freeTiles } from "./board";
import { boardOf, newGame, take, type Game } from "./game";
import MahjongHome from "./MahjongHome.svelte";
import MahjongTable from "./MahjongTable.svelte";
import { MahjongSession } from "./session.svelte";
import { gameSave, optionsSave, recordsSave } from "./store";
import { matches } from "./tiles";

const { goto } = vi.hoisted(() => ({ goto: vi.fn() }));
vi.mock("$app/navigation", async () => ({
  ...(await import("$lib/setup/testNav.svelte")),
  goto,
}));
vi.mock("$lib/audio.svelte", () => ({ play: vi.fn() }));
vi.mock("$app/state", () => import("$lib/setup/testNav.svelte"));

/** A game one pair away from the end of its own solution, or stuck. */
function nearly(test: (game: Game) => boolean): Game {
  for (let seed = 0; seed < 300; seed++) {
    let game = newGame("obelisco", seed);
    for (;;) {
      if (test(game)) return game;
      const board = boardOf(game)!;
      const pair = freePairs(board.shape, board.present, board.faces)[0];
      if (!pair) break;
      game = take(game, board, pair[0], pair[1])!;
    }
  }
  throw new Error("no such game");
}

const tileAt = (i: number) => document.querySelector<HTMLElement>(`[data-tile="${i}"]`)!;
const stats = () => screen.getByTestId("mahjong-stats").textContent;

beforeEach(() => {
  localStorage.clear();
  resetNav();
  goto.mockClear();
  setLocale("es");
  optionsSave.save({ layout: "obelisco", assisted: true });
});

describe("the mahjong table", () => {
  it("takes a pair with two taps, undoes it and keeps the game", async () => {
    const session = new MahjongSession();
    render(MahjongTable, { session });
    const { shape, present, faces } = session.board;
    const [a, b] = freePairs(shape, present, faces)[0];
    await fireEvent.click(tileAt(a));
    expect(tileAt(a).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("status").textContent).toContain("la que hace par");
    await fireEvent.click(tileAt(b));
    expect(stats()).toContain("70 fichas");
    expect(gameSave.load()?.moves).toEqual([[a, b]]);
    await fireEvent.click(screen.getByRole("button", { name: "Deshacer" }));
    expect(stats()).toContain("72 fichas");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Deshacer" }).disabled).toBe(true);
  });

  it("says why a tile can't be taken, and moves the pick to one that doesn't match", async () => {
    const session = new MahjongSession();
    render(MahjongTable, { session });
    const { shape, present, faces } = session.board;
    await fireEvent.click(tileAt(faces.findIndex((_, t) => shape.above[t].length)));
    expect(screen.getByRole("status").textContent).toContain("otra ficha encima");
    const [first, ...rest] = freeTiles(shape, present);
    const other = rest.find((t) => !matches(faces[first], faces[t]))!;
    await fireEvent.click(tileAt(first));
    await fireEvent.click(tileAt(other));
    expect(session.selected).toBe(other);
    await fireEvent.click(tileAt(other));
    expect(session.selected).toBeNull();
    expect(session.board.left).toBe(72);
  });

  it("marks a pair as a hint, from its key too, and counts it", async () => {
    const session = new MahjongSession();
    render(MahjongTable, { session });
    await fireEvent.keyDown(window, { key: "h" });
    expect(document.querySelectorAll(".hinted")).toHaveLength(2);
    expect(screen.getByRole("status").textContent).toContain("Pista");
    expect(session.game.hints).toBe(1);
    await fireEvent.click(screen.getByRole("button", { name: "Pista" }));
    expect(session.game.hints).toBe(1); // the same hint, still in sight
  });

  it("dims the blocked tiles until told not to", async () => {
    render(MahjongTable);
    expect(document.querySelectorAll(".dim").length).toBeGreaterThan(0);
    await fireEvent.click(screen.getByRole("button", { name: "Libres" }));
    expect(document.querySelectorAll(".dim")).toHaveLength(0);
    expect(optionsSave.load()?.assisted).toBe(false);
  });

  it("offers ways on when it gets stuck", async () => {
    gameSave.save(
      nearly((g) => {
        const b = boardOf(g)!;
        return b.left > 8 && freePairs(b.shape, b.present, b.faces).length === 0;
      }),
    );
    const session = new MahjongSession();
    render(MahjongTable, { session });
    expect(screen.getByRole("dialog", { name: "No quedan pares" })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Mezclar las que quedan" }));
    expect(session.game.shuffles).toHaveLength(1);
    expect(screen.queryByRole("dialog", { name: "No quedan pares" })).toBeNull();
  });

  it("ends with the time, its record and another game", async () => {
    const last = nearly((g) => {
      const b = boardOf(g)!;
      return b.left === 2 && freePairs(b.shape, b.present, b.faces).length === 1;
    });
    gameSave.save({ ...last, ms: 65_000 });
    const session = new MahjongSession();
    render(MahjongTable, { session });
    const { shape, present, faces } = session.board;
    const [a, b] = freePairs(shape, present, faces)[0];
    await fireEvent.click(tileAt(a));
    await fireEvent.click(tileAt(b));
    const result = screen.getByRole("dialog", { name: "¡Mesa limpia!" });
    expect(result.textContent).toContain("1:05");
    expect(result.textContent).toContain("Tu mejor tiempo en Obelisco");
    expect(recordsSave.load()?.obelisco?.won).toBe(1);
    expect(gameSave.load()).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Otra partida" }));
    expect(session.board.left).toBe(72);
    expect(session.game.again).toBe(false);
  });

  it("runs the clock from the first tap, and not while the page is away", () => {
    const session = new MahjongSession();
    session.tick(1000);
    expect(session.ms).toBe(0);
    session.resume(1000);
    session.tick(3000);
    session.pause(4000);
    session.tick(9000);
    expect(session.ms).toBe(3000);
    expect(gameSave.load()?.ms).toBe(3000);
  });

  it("deals another layout from the menu", async () => {
    const session = new MahjongSession();
    render(MahjongTable, { session });
    HTMLDialogElement.prototype.showModal ??= () => {};
    await fireEvent.click(screen.getByRole("button", { name: "Nueva" }));
    await fireEvent.click(screen.getByText("Sol de Mayo"));
    expect(session.board.left).toBe(100);
    expect(optionsSave.load()?.layout).toBe("sol");
  });
});

describe("mahjong's home", () => {
  it("deals the last layout, or goes on with the game left halfway", async () => {
    const { unmount } = render(MahjongHome);
    expect(screen.getByRole("link", { name: /Jugar Obelisco, 72 fichas/ })).toBeTruthy();
    unmount();
    gameSave.save({ ...nearly((g) => g.moves.length === 5), ms: 61_000 });
    render(MahjongHome);
    const link = screen.getByRole("link", { name: /Seguir la partida/ });
    expect(link.textContent).toContain("quedan 62 fichas, 1:01");
    expect(link.getAttribute("href")).toBe("/mahjong/play");
  });

  it("starts the layout picked", async () => {
    HTMLDialogElement.prototype.showModal ??= () => {};
    render(MahjongHome);
    await fireEvent.click(screen.getByRole("button", { name: /Elegir figura/ }));
    await tick();
    await fireEvent.click(screen.getByText("Cancha"));
    expect(gameSave.load()?.layout).toBe("cancha");
    expect(goto).toHaveBeenCalledWith("/mahjong/play", { replaceState: true });
  });
});
