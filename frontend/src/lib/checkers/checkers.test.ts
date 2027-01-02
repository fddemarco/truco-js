import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cellName, cellNamed } from "./cells";
import CheckersTable from "./CheckersTable.svelte";
import { drawn, landings, movingAlong, movingAt, onward } from "./moves";
import { CheckersSession, legMs, stepBeat } from "./session.svelte";
import { eventText, outcome, why } from "./text";
import type {
  CheckersEvent,
  CheckersMove,
  CheckersPiece,
  CheckersSeatView,
  CheckersStepView,
  CheckersView,
} from "./types";

const at = (names: string) => names.split(" ").map((name) => cellNamed(name)!);
const move = (path: string, taken = ""): CheckersMove => ({
  path: at(path),
  taken: taken ? at(taken) : [],
});
const ev = (kind: string, seat: number | null = null, extra: Partial<CheckersEvent> = {}) =>
  ({ kind, seat, taken: [], crowned: false, ...extra }) as CheckersEvent;

const seat = (i: number): CheckersSeatView =>
  ({
    seat: i,
    name: ["Ana", "Beto"][i],
    character: "rock",
    kind: i === 0 ? "human" : "bot",
    joined: true,
    online: true,
    white: i === 0,
    pieces: 12,
    checkers: 0,
  }) as unknown as CheckersSeatView;

/** Seat 0's pieces and seat 1's; the checkers in capitals ("C3"). */
const pieces = (...names: [string, string]): CheckersPiece[] =>
  names.flatMap((of, owner) =>
    of.split(" ").map((name, i) => ({
      id: owner * 12 + i,
      seat: owner,
      cell: cellNamed(name.toLowerCase())!,
      king: name !== name.toLowerCase(),
    })),
  );

function makeView(extra: Partial<CheckersView> = {}): CheckersView {
  return {
    id: "d1",
    game: "checkers",
    version: 3,
    started: true,
    seats: [seat(0), seat(1)],
    score: [0, 0],
    to_act: 0,
    events: [],
    me: 0,
    step: 1,
    capture: "mandatory",
    pieces: pieces("c3 a1", "f6 h8"),
    moves: [move("c3 b4"), move("c3 d4"), move("a1 b2")],
    huffable: [],
    turn: 4,
    quiet_left: 40,
    assisted: false,
    hint: null,
    winners: [],
    end: null,
    finished: false,
    ended: false,
    steps: [],
    base: null,
    ...extra,
  } as unknown as CheckersView;
}

// A chain that forks: c3 takes d4 to e5, and from there d6 or f6.
const FORK = [move("c3 e5 c7", "d4 d6"), move("c3 e5 g7", "d4 f6")];
const forked = (extra: Partial<CheckersView> = {}) =>
  makeView({ pieces: pieces("c3 a1", "d4 d6 f6"), moves: FORK, ...extra });

function table(view: CheckersView, extra: Record<string, unknown> = {}) {
  const onPlay = vi.fn<(path: readonly number[], made: number) => Promise<void>>(async () => {});
  const onHuff = vi.fn<(cell: number) => Promise<void>>(async () => {});
  const props = {
    view,
    mySeats: [0],
    events: [],
    busy: false,
    thinking: false,
    beatSeat: null,
    moving: null,
    slide: 0,
    onPlay,
    onHuff,
    ...extra,
  };
  return { onPlay, onHuff, ...render(CheckersTable, { props: props as never }) };
}
const cell = (name: string) =>
  screen.getByTestId("board").querySelector<HTMLElement>(`[data-cell="${cellNamed(name)}"]`)!;
const tap = (name: string) => fireEvent.click(cell(name));
const marked = (mark: string) =>
  [...screen.getByTestId("board").querySelectorAll<HTMLElement>(`.cell.${mark}`)]
    .map((e) => cellName(Number(e.dataset.cell)))
    .sort();
const line = (of = 0) => screen.getByTestId(`line-${of}`).textContent;
const huffButton = () => screen.getByRole<HTMLButtonElement>("button", { name: /Soplar/ });

describe("moving a piece", () => {
  it("shows where the chosen piece goes, and sends the move", async () => {
    const { onPlay } = table(makeView());
    expect(line()).toBe("Te toca");
    await tap("c3");
    expect(marked("selected")).toEqual(["c3"]);
    expect(marked("target")).toEqual(["b4", "d4"]);
    await tap("d4");
    expect(onPlay).toHaveBeenCalledExactlyOnceWith(at("c3 d4"), 1);
  });

  it("changes to another piece, or puts it back", async () => {
    const { onPlay } = table(makeView());
    await tap("c3");
    await tap("a1");
    expect(marked("target")).toEqual(["b2"]);
    await tap("a1");
    expect(marked("selected")).toEqual([]);
    await tap("c3");
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(marked("selected")).toEqual([]);
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("frames the pieces that have to take, and says why another can't move", async () => {
    table(forked());
    expect(line()).toBe("Tenés que comer 2");
    expect(marked("can")).toEqual(["c3"]);
    await tap("a1");
    expect(line()).toBe("Tenés que comer con otra ficha");
  });

  it("builds a chain that forks jump by jump", async () => {
    const { onPlay } = table(forked());
    await tap("c3");
    expect(marked("capture")).toEqual(["e5"]);
    await tap("e5");
    expect(line()).toBe("Seguís comiendo: ¿dónde caés?");
    expect(marked("capture")).toEqual(["c7", "g7"]);
    expect(cell("e5").getAttribute("aria-label")).toBe("e5, ficha blanca");
    expect(onPlay).not.toHaveBeenCalled();
    await tap("g7");
    expect(onPlay).toHaveBeenCalledExactlyOnceWith(at("c3 e5 g7"), 2);
  });

  it("does nothing out of turn", async () => {
    const { onPlay } = table(makeView({ to_act: 1, moves: [] }));
    await tap("c3");
    expect(marked("selected")).toEqual([]);
    expect(onPlay).not.toHaveBeenCalled();
    expect(line()).toBe("Le toca a Beto");
  });

  it("waits for the answer before another move", async () => {
    let done = () => {};
    const onPlay = vi.fn(() => new Promise<void>((r) => (done = r)));
    table(makeView(), { onPlay });
    await tap("c3");
    await tap("d4");
    await tap("a1");
    expect(marked("selected")).toEqual([]);
    done();
    await vi.waitFor(async () => {
      await tap("a1");
      expect(marked("target")).toEqual(["b2"]);
    });
    expect(onPlay).toHaveBeenCalledTimes(1);
  });
});

describe("huff", () => {
  const huffSound = (extra: Partial<CheckersView> = {}) =>
    makeView({ capture: "huff", huffable: at("f6 h8"), ...extra });

  it("offers the piece that didn't take, or the one tapped", async () => {
    const { onHuff } = table(huffSound());
    expect(line()).toBe("¡Beto no comió! Soplale la ficha o jugá");
    expect(marked("can")).toEqual(["f6", "h8"]);
    expect(huffButton().textContent).toContain("f6");
    await tap("h8");
    expect(huffButton().textContent).toContain("h8");
    await fireEvent.click(huffButton());
    expect(onHuff).toHaveBeenCalledExactlyOnceWith(cellNamed("h8"));
  });

  it("has a key, and lets you just move", async () => {
    const { onHuff, onPlay } = table(huffSound());
    await fireEvent.keyDown(window, { key: "s" });
    expect(onHuff).toHaveBeenCalledExactlyOnceWith(cellNamed("f6"));
    await tap("c3");
    await tap("b4");
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it("doesn't tell you that you can take", () => {
    table(forked({ capture: "huff" }));
    expect(line()).toBe("Te toca");
    expect(marked("can")).toEqual([]);
    expect(huffButton().disabled).toBe(true);
  });

  it("isn't there when taking is compulsory", () => {
    table(makeView());
    expect(screen.queryByRole("button", { name: /Soplar/ })).toBeNull();
  });
});

describe("the table", () => {
  it("is seen from this player's side", () => {
    table(makeView({ me: 1 }), { mySeats: [1] });
    expect(screen.getByTestId("board").querySelector<HTMLElement>(".cell")!.dataset.cell).toBe(
      String(cellNamed("h1")),
    );
  });

  it("gives each of two people their line, and doesn't turn between moves", () => {
    const { unmount } = table(makeView({ capture: "huff" }), { mySeats: [0, 1] });
    expect([line(0), line(1)]).toEqual(["Te toca", ""]);
    unmount();
    table(makeView({ capture: "huff", me: 1, to_act: 1, moves: [move("f6 e5")] }), {
      mySeats: [0, 1],
    });
    expect([line(0), line(1)]).toEqual(["", "Te toca"]);
    expect(screen.getByTestId("board").querySelector<HTMLElement>(".cell")!.dataset.cell).toBe("0");
    expect(
      within(screen.getByTestId("plate-1")).getByRole("button", { name: /Soplar/ }),
    ).toBeTruthy();
  });

  it("tells whoever waits what was just done", () => {
    const events = [ev("play", 1, { path: at("f6 d4 b2"), taken: at("e5 c3") })];
    const beat = { busy: true, beatSeat: 1, events };
    const { unmount } = table(makeView(), beat);
    expect(line(0)).toBe("¡Beto comió 2!");
    unmount();
    table(makeView(), { ...beat, mySeats: [0, 1] });
    expect([line(0), line(1)]).toEqual(["¡Beto comió 2!", ""]);
  });

  it("marks the hint's piece and where it goes", async () => {
    table(makeView({ assisted: true, hint: move("c3 d4") }));
    await fireEvent.click(screen.getByRole("button", { name: "Pista" }));
    expect(line()).toBe("Pista: c3 a d4");
    expect(marked("hint")).toEqual(["c3", "d4"]);
    expect(marked("selected")).toEqual(["c3"]);
  });

  it("warns when it is about to be draw (D7.3)", () => {
    const { unmount } = table(makeView({ quiet_left: 10 }));
    const quiet = () => screen.getByTestId("quiet");
    expect(quiet().textContent).toBe("Tablas en 10 jugadas");
    expect(quiet().dataset.off).toBeUndefined();
    unmount();
    table(makeView({ quiet_left: 11 }));
    expect(quiet().dataset.off).toBe("true");
  });

  it("shows who won and why, once the last move has been seen", () => {
    const over = makeView({ finished: true, to_act: null, winners: [0], end: "no_moves" });
    const { unmount } = table(over, { busy: true, beatSeat: 0 });
    expect(screen.queryByTestId("end")).toBeNull();
    unmount();
    table(over);
    expect(screen.getByTestId("end").textContent).toContain("¡Ganaste!");
    expect(screen.getByTestId("end").textContent).toContain("Beto se quedó sin jugadas.");
  });

  it("gives a spectator nothing to press", async () => {
    table(makeView({ me: null, moves: [], capture: "huff", assisted: true }), { mySeats: [] });
    expect(screen.queryByRole("button", { name: /Soplar|Pista/ })).toBeNull();
    expect(line(0)).toBe("Le toca a Ana");
  });
});

describe("building a move", () => {
  it("goes straight to the end of a chain when only one leads there", () => {
    const [toC7] = FORK;
    expect(onward(FORK, at("c3"), cellNamed("c7")!)).toEqual({ way: at("c3 e5"), move: toC7 });
    expect(onward(FORK, at("c3"), cellNamed("e5")!)).toEqual({ way: at("c3 e5"), move: null });
    expect(onward(FORK, at("c3"), cellNamed("a1")!)).toBeNull();
  });

  it("marks nothing before a piece is chosen", () => {
    expect(landings(FORK, [])).toEqual({ target: [], capture: [] });
  });

  it("draws a piece on its way, and fades what it jumped", () => {
    const on = drawn(pieces("c3 a1", "d4 d6 f6"), movingAlong(FORK, at("c3 e5")));
    expect(on.map((p) => cellName(p.cell))).toEqual(["e5", "a1", "d4", "d6", "f6"]);
    expect(on.filter((p) => p.gone).map((p) => cellName(p.cell))).toEqual(["d4"]);
    expect(movingAlong(FORK, at("c3"))).toBeNull();
    expect(movingAt(FORK[1], 2).gone).toEqual(at("d4 f6"));
  });
});

describe("the words", () => {
  it("has a line for what matters", () => {
    const text = (e: CheckersEvent) => eventText(e, makeView());
    expect(text(ev("deal", 0))).toBe("Tenés las blancas: empezás vos");
    expect(text(ev("deal", 1))).toBe("Empieza Beto, con las blancas");
    expect(text(ev("play", 1))).toBeNull();
    expect(text(ev("play", 0, { taken: [1] }))).toBe("Comiste una");
    expect(text(ev("play", 1, { taken: [1] }))).toBe("Beto comió una");
    expect(text(ev("play", 0, { taken: [1, 2] }))).toBe("¡Comiste 2!");
    expect(text(ev("play", 1, { taken: [1], crowned: true }))).toBe("¡Beto hizo dama!");
    expect(text(ev("play", 0, { crowned: true }))).toBe("¡Hiciste dama!");
    expect(text(ev("huff", 1))).toBe("¡Beto sopló una ficha!");
    expect(text(ev("huff", 0))).toBe("¡Soplada! Ahora jugá");
    expect(text(ev("result", 0))).toBeNull();
  });

  it("says who won to one player, to two and at draw", () => {
    const won = makeView({ winners: [0], end: "no_pieces" });
    expect(outcome(won, [0])).toBe("¡Ganaste!");
    expect(outcome(won, [0, 1])).toBe("¡Ganó Ana!");
    expect(outcome(won, [1])).toBe("¡Ganó Ana!");
    expect(why(won)).toBe("Beto se quedó sin fichas.");
    const tied = makeView({ end: "repetition" });
    expect(outcome(tied, [0])).toBe("Tablas");
    expect(why(tied)).toBe("La misma posición salió tres veces.");
    expect(why(makeView())).toBe("");
  });
});

describe("the session", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const step = (events: CheckersEvent[], by: number | null, view = makeView(), index = 2) =>
    ({ index, seat: by, events, view }) as unknown as CheckersStepView;
  const took = (by: number) =>
    ev("play", by, { path: at("f6 d4 b2"), taken: at("e5 c3"), crowned: false });

  it("lets the rival think, but not whoever plays on this device", () => {
    expect(stepBeat(step([took(1)], 1), 0).think).toBeGreaterThan(0);
    expect(stepBeat(step([took(0)], 0), 0).think).toBe(0);
    expect(stepBeat(step([took(1)], 1), 0, true).think).toBe(0);
  });

  it("gives each jump its time, and the end some more", () => {
    const one = ev("play", 0, { path: at("c3 d4") });
    const ms = (...events: CheckersEvent[]) => stepBeat(step(events, 0), 0).ms;
    expect(ms(took(0))).toBeCloseTo(ms(one) + legMs());
    expect(ms(one, ev("result", 0))).toBeGreaterThan(ms(one));
    expect(ms(ev("huff", 0))).toBeGreaterThan(ms(one));
  });

  it("moves the piece jump by jump, and then lands on the new table", () => {
    const game = new CheckersSession("d1", () => {});
    game.tokens = { 0: "a" };
    game.seat = 0;
    game.show(makeView());
    const next = makeView({ version: 4, turn: 5, step: 2 });
    game.show({ ...next, steps: [step([took(1)], 1, next)] });
    const { think } = stepBeat(step([took(1)], 1, next), 0);
    expect(game.thinking).toBe(true);
    vi.advanceTimersByTime(think + 1);
    expect(game.moving).toMatchObject({ at: cellNamed("d4"), gone: at("e5") });
    vi.advanceTimersByTime(legMs());
    expect(game.moving).toMatchObject({ at: cellNamed("b2"), gone: at("e5 c3") });
    expect(game.view?.turn).toBe(4);
    vi.advanceTimersByTime(legMs());
    expect(game.moving).toBeNull();
    expect(game.view?.turn).toBe(5);
  });

  it("changes hands with no curtain, and asks for the next player's own view", () => {
    const game = new CheckersSession("local.d", () => {});
    const refresh = vi.spyOn(game, "refresh").mockResolvedValue();
    game.tokens = { 0: "a", 1: "b" };
    game.seat = 0;
    game.show(makeView({ to_act: 1, moves: [] }));
    expect(game.seat).toBe(1);
    expect(game.revealed).toBe(true);
    expect(refresh).toHaveBeenCalled();
  });
});
