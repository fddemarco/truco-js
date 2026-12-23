import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BackgammonTable from "./BackgammonTable.svelte";
import {
  columnOf,
  HALF_D,
  HALF_W,
  nearly,
  OFF_X,
  pointAt,
  RIGHT,
  spotOf,
  turnTall,
} from "./layout";
import { BAR, OFF, pips, side, START, type Checkers } from "./rules";
import { BackgammonSession, stepBeat } from "./session.svelte";
import { MOVE_S } from "./show";
import { diceText, eventText } from "./text";
import type { BackgammonEvent, BackgammonStepView, BackgammonView } from "./types";

// jsdom has no WebGL, so the table draws its flat board: the same promises as the 3D one.

const ev = (kind: string, seat: number | null = null, extra: Partial<BackgammonEvent> = {}) =>
  ({ kind, seat, dice: [], moves: [], ...extra }) as BackgammonEvent;

const seat = (i: number, checkers: Checkers = START) => ({
  seat: i,
  name: ["Ana", "Beto"][i],
  character: "roca" as const,
  marker: null,
  kind: i === 0 ? ("human" as const) : ("bot" as const),
  joined: true,
  online: true,
  forfeit_at: null,
  checkers: [...checkers],
  pips: pips(checkers),
});

function makeView(extra: Partial<BackgammonView> = {}): BackgammonView {
  return {
    id: "b1",
    game: "backgammon",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [seat(0), seat(1)],
    score: [0, 0],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [],
    me: 0,
    step: 1,
    target: 3,
    cubo: false,
    partida: 1,
    phase: "mover",
    dice: [5, 3],
    cube: 1,
    cube_for: null,
    crawford: false,
    can_double: false,
    assisted: false,
    hint: null,
    last: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as unknown as BackgammonView;
}
const rolling = (extra: Partial<BackgammonView> = {}) =>
  makeView({ phase: "tirar", dice: [], ...extra });

const idle = { events: [] as BackgammonEvent[], busy: false, thinking: false, beatSeat: null };
async function table(view: BackgammonView, more: Record<string, unknown> = {}) {
  const onRoll = vi.fn(async () => {});
  const onMove = vi.fn(async () => {});
  const onCube = vi.fn(async () => {});
  const made = render(BackgammonTable, {
    props: { near: 0, ...idle, view, onRoll, onMove, onCube, ...more } as never,
  });
  await tick();
  return { onRoll, onMove, onCube, ...made };
}
const line = () => screen.getByTestId("line").textContent;
const button = (name: RegExp) =>
  within(screen.getByTestId("actions")).getByRole<HTMLButtonElement>("button", { name });
/** What the keyboard and screen readers have for each choice. */
const pick = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const key = (name: string) => fireEvent.keyDown(window, { key: name });
const lit = (what: "start" | "end") =>
  screen
    .queryAllByTestId(new RegExp(`^${what}-`))
    .map((e) => Number(e.dataset.testid!.split("-")[1]))
    .sort((a, b) => b - a);
const dice = () =>
  screen
    .getAllByTestId("die")
    .map(
      (d) => d.querySelector("svg")!.getAttribute("aria-label") + (d.matches(".spent") ? "x" : ""),
    );

/** Taps the flat board at a point of the near player: its box is as many pixels as it is wide. */
async function touch(point: number) {
  const { x, z } = spotOf(0, point, 0);
  vi.stubGlobal(
    "DOMPoint",
    class {
      constructor(
        public x: number,
        public y: number,
      ) {}
      matrixTransform() {
        return { x, y: z };
      }
    },
  );
  const board = screen.getByRole("img", { name: "El tablero" }) as unknown as SVGSVGElement;
  board.getScreenCTM = () => ({ inverse: () => ({}) }) as DOMMatrix;
  await fireEvent.click(board);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("where everything lies", () => {
  it("keeps the near player's home at the bottom right, and the rival's across", () => {
    for (let point = 1; point <= 24; point++) {
      const { x, z } = spotOf(0, point, 0);
      expect(x > 0).toBe(point <= 6 || point >= 19);
      expect(z > 0).toBe(point <= 12);
      expect(spotOf(1, point, 0)).toEqual({ x, z: -z, layer: 0 });
      expect(columnOf(nearly(1, point))).toBeCloseTo(x);
    }
  });

  it("finds a point from its place, for either player", () => {
    for (const who of [0, 1] as const)
      for (let point = OFF; point <= BAR; point++) {
        const { x, z } = spotOf(who, point, 0);
        expect(pointAt(who, x, z)).toBe(point);
      }
    expect(pointAt(0, 0, HALF_D + 3)).toBeNull();
    expect(pointAt(0, -HALF_W - 3, 0)).toBeNull();
    expect(pointAt(0, RIGHT + 1, 0)).toBeNull();
  });

  it("fits fifteen on a point, on the bar and off the board", () => {
    for (const point of [OFF, 6, BAR]) {
      const all = Array.from({ length: 15 }, (_, i) => spotOf(0, point, i));
      expect(new Set(all.map((s) => JSON.stringify(s))).size).toBe(15);
      expect(all.every(({ z }) => z > 0 && z < HALF_D)).toBe(true);
    }
    expect(spotOf(0, OFF, 0)).toMatchObject({ x: OFF_X, edge: true });
  });

  it("stands on its end in a tall window", () => {
    expect(turnTall(true, ...turnTall(true, 3, -2))).toEqual([3, -2]);
    expect(turnTall(false, 3, -2)).toEqual([3, -2]);
  });
});

describe("choosing a turn", () => {
  it("says what to do at each step, and sends the turn whole", async () => {
    const { onMove } = await table(makeView());
    expect(line()).toBe("Mové 5 y 3: elegí una ficha");
    expect(lit("start")).toEqual([24, 13, 8, 6]);
    expect(button(/Listo/).disabled).toBe(true);
    await touch(13);
    expect(line()).toBe("Tocá a dónde va");
    expect(lit("end")).toEqual([10, 8, 5]);
    await touch(8);
    expect(dice()).toEqual(["5x", "3"]);
    expect(line()).toBe("Mové 3: elegí una ficha");
    await touch(6); // only the 3 is left: there is one place to go
    expect(dice()).toEqual(["5x", "3x"]);
    expect(line()).toBe("Tocá Listo para terminar el turno");
    expect(onMove).not.toHaveBeenCalled();
    await fireEvent.click(button(/Listo/));
    expect(onMove).toHaveBeenCalledWith([
      { start: 13, die: 5 },
      { start: 6, die: 3 },
    ]);
  });

  it("goes the whole way with one checker, and undoes it a die at a time", async () => {
    await table(makeView());
    await touch(13);
    await touch(5);
    expect(button(/Listo/).disabled).toBe(false);
    await fireEvent.click(button(/Deshacer/));
    expect(button(/Listo/).disabled).toBe(true);
    expect(dice().filter((d) => d.endsWith("x"))).toHaveLength(1);
    await fireEvent.click(button(/Deshacer/));
    expect(dice()).toEqual(["5", "3"]);
    expect(button(/Deshacer/).disabled).toBe(true);
  });

  it("lets go of a checker with a second tap, or a tap elsewhere", async () => {
    await table(makeView());
    await touch(13);
    await touch(13);
    expect(lit("end")).toEqual([]);
    await touch(13);
    await touch(2);
    expect(lit("end")).toEqual([]);
    expect(lit("start")).toEqual([24, 13, 8, 6]);
  });

  it("shows a double's four dice, darker as they are played (B3.4)", async () => {
    await table(makeView({ dice: [2, 2] }));
    expect(dice()).toEqual(["2", "2", "2", "2"]);
    expect(line()).toBe("Mové 2, 4 veces: elegí una ficha");
    await pick("La ficha de la casilla 6");
    await pick("A la casilla 4");
    expect(dice()).toEqual(["2x", "2", "2", "2"]);
  });

  it("has a checker on the bar already picked (B4.2)", async () => {
    const hit = side({ 25: 1, 24: 1, 13: 5, 8: 3, 6: 5 });
    await table(makeView({ dice: [4, 1], seats: [seat(0, hit), seat(1)] as never }));
    expect(line()).toBe("Te comieron una ficha: primero entrala");
    expect(lit("start")).toEqual([BAR]);
    expect(lit("end")).toEqual([24, 21, 20]);
    await touch(21);
    expect(lit("start")).toEqual([24, 21, 8, 6]);
  });

  it("takes checkers off at the end (B5.1)", async () => {
    const last = side({ 5: 1, 3: 1 });
    const { onMove } = await table(makeView({ seats: [seat(0, last), seat(1)] as never }));
    expect(line()).toBe("Ya podés sacar fichas. Te queda 5 y 3");
    await pick("La ficha de la casilla 5");
    await pick("Sacarla del tablero");
    await key("Enter"); // not yet: there is a die left
    expect(onMove).not.toHaveBeenCalled();
    await touch(3);
    await key("Enter");
    expect(onMove).toHaveBeenCalledWith([
      { start: 5, die: 5 },
      { start: 3, die: 3 },
    ]);
  });

  it("ends the turn when the other die can't be played (B3.6)", async () => {
    const blocked = side({ 24: 5, 19: 2, 18: 2, 17: 2, 16: 2, 14: 2 });
    await table(
      makeView({
        dice: [6, 5],
        seats: [seat(0, side({ 13: 1 })), seat(1, blocked)] as never,
      }),
    );
    await touch(13);
    expect(line()).toBe("No hay más jugadas: tocá Listo");
  });

  it("is played with the keys too", async () => {
    const { onRoll, rerender } = await table(rolling());
    await key(" ");
    expect(onRoll).toHaveBeenCalledTimes(1);
    await rerender({ view: makeView({ step: 2 }) } as never);
    await pick("La ficha de la casilla 13");
    await key("Escape");
    expect(lit("end")).toEqual([]);
    await pick("La ficha de la casilla 13");
    await pick("A la casilla 8");
    await key("Backspace");
    expect(dice()).toEqual(["5", "3"]);
  });

  it("walks through the hint", async () => {
    const moves = [
      { start: 8, die: 5 },
      { start: 6, die: 3 },
    ];
    await table(makeView({ assisted: true, hint: { kind: "mover", moves } }));
    await touch(24);
    await fireEvent.click(button(/Pista/));
    expect(line()).toBe("Pista: llevá la ficha marcada a donde brilla");
    expect([lit("start"), lit("end")]).toEqual([[8], [3]]);
    await touch(3);
    await fireEvent.click(button(/Pista/));
    expect([lit("start"), lit("end")]).toEqual([[6], [3]]);
  });

  it("does nothing on the rival's turn, and gives a spectator no buttons", async () => {
    const { onMove, unmount } = await table(makeView({ to_act: 1 }));
    expect(line()).toBe("Le toca a Beto");
    expect(lit("start")).toEqual([]);
    await touch(13);
    await key("Enter");
    expect(onMove).not.toHaveBeenCalled();
    unmount();
    await table(makeView({ me: null }));
    expect(screen.queryByTestId("actions")).toBeNull();
  });
});

describe("the cube", () => {
  it("is offered before rolling (B8.2)", async () => {
    const { onCube, unmount } = await table(rolling({ cubo: true, can_double: true }));
    expect(line()).toBe("Te toca: tirá los dados, o doblá antes");
    await fireEvent.click(button(/Doblar/));
    expect(onCube).toHaveBeenCalledWith("doblar");
    unmount();
    await table(rolling({ cubo: true, crawford: true }));
    expect(button(/Doblar/).disabled).toBe(true);
    expect(screen.getByTestId("scores").textContent).toContain("sin doblar");
  });

  it("is answered saying what each answer means (B8.3)", async () => {
    const { onCube } = await table(rolling({ cubo: true, phase: "responder" }));
    expect(line()).toBe("Beto quiere jugar por 2. ¿Aceptás?");
    expect(button(/No aceptar/).textContent).toContain("perdés 1");
    await fireEvent.click(button(/^Aceptar/));
    expect(onCube).toHaveBeenCalledWith("aceptar");
  });
});

describe("a move on screen", () => {
  it("tells a throw's numbers once the dice lie still", async () => {
    const before = rolling({ to_act: 1 });
    const { rerender } = await table(before);
    const events = [ev("tirar", 1, { dice: [6, 4], seed: 3 })];
    const view = makeView({ to_act: 1, dice: [6, 4], step: 2 });
    await rerender({ view, events, busy: true, beatSeat: 1 } as never);
    expect(line()).toBe("Beto tira los dados…");
    await vi.advanceTimersByTimeAsync(5000);
    expect(line()).toBe("Beto sacó 6 y 4");
    expect(dice()).toEqual(["6", "4"]);
  });

  it("plays the rival's turn checker by checker, and says who was hit", async () => {
    const mine = side({ 24: 2, 13: 5, 8: 3, 6: 4, 5: 1 });
    const { rerender } = await table(
      makeView({ to_act: 1, seats: [seat(0, mine), seat(1)] as never }),
    );
    const after = side({ 25: 1, 24: 2, 13: 5, 8: 3, 6: 4 });
    const theirs = side({ 24: 1, 20: 1, 13: 4, 8: 4, 6: 5 });
    const moves = [
      { start: 24, end: 20, hit: true },
      { start: 13, end: 8, hit: false },
    ];
    await rerender({
      view: rolling({ step: 2, seats: [seat(0, after), seat(1, theirs)] as never }),
      events: [ev("mover", 1, { moves })],
      busy: true,
      beatSeat: 1,
    } as never);
    const onBar = () =>
      [...document.querySelectorAll("circle.checker")].filter((c) => c.getAttribute("cx") === "0")
        .length;
    expect(onBar()).toBe(0);
    await vi.advanceTimersByTimeAsync(20);
    expect(onBar()).toBe(1);
    expect(line()).toBe("¡Beto comió una ficha!");
    await vi.advanceTimersByTimeAsync(2000);
    await rerender({ events: [], busy: false, beatSeat: null } as never);
    expect(onBar()).toBe(1);
  });

  it("shakes the cup from the moment one rolls", async () => {
    let answer = () => {};
    const onRoll = vi.fn(() => new Promise<void>((done) => (answer = done)));
    const { rerender } = await table(rolling(), { onRoll });
    await fireEvent.click(button(/Tirar/));
    await vi.advanceTimersByTimeAsync(400);
    expect(document.querySelector(".dice.rolling")).not.toBeNull();
    const events = [ev("tirar", 0, { dice: [3, 1], seed: 8 })];
    await rerender({
      view: makeView({ dice: [3, 1], step: 2 }),
      events,
      busy: true,
      beatSeat: 0,
    } as never);
    expect(line()).toBe("Tirando los dados…");
    await vi.advanceTimersByTimeAsync(5000);
    answer();
    await rerender({ events: [], busy: false, beatSeat: null } as never);
    expect(dice()).toEqual(["3", "1"]);
    expect(line()).toBe("Mové 3 y 1: elegí una ficha");
  });
});

describe("the end", () => {
  it("says who won the partida, why it is worth that, and the score", async () => {
    const last = { winner: 0, win: "gammon", points: 4, cube: 2 } as BackgammonView["last"];
    const { unmount } = await table(rolling({ to_act: null, last, score: [2, 0], target: 5 }));
    const end = () => screen.getByTestId("end").textContent;
    expect(end()).toContain("Ana gana la partida");
    expect(end()).toContain("Gammon");
    expect(end()).toContain("Con el cubo en 2");
    expect(end()).toContain("+4");
    unmount();
    await table(rolling({ to_act: null, last, winner: 0, finished: true, score: [4, 0] }));
    expect(end()).toContain("¡Ganó Ana!");
  });
});

describe("the words for what happened", () => {
  const text = (e: BackgammonEvent, me = 0) => eventText(e, makeView(), me);

  it("has a line for each event", () => {
    expect(text(ev("reparto", 1, { dice: [3, 5] }))).toBe(
      "Ana sacó 3 y Beto sacó 5: empieza Beto con esos dos dados",
    );
    expect(text(ev("pasar", 0))).toBe("No podés mover: perdés el turno");
    expect(text(ev("pasar", 1))).toBe("Beto no puede mover y pasa");
    expect(text(ev("doblar", 1, { value: 2 }))).toBe("Beto quiere jugar por 2");
    expect(text(ev("aceptar", 0, { value: 2 }))).toBe("Ana acepta: la partida vale 2");
    expect(text(ev("rechazar", 0))).toBe("Ana no acepta y pierde la partida");
    expect(text(ev("mover", 0))).toBeNull();
    expect(text(ev("fin", 0))).toBeNull();
  });

  it("names the dice left", () => {
    expect([diceText([]), diceText([4]), diceText([4, 4, 4]), diceText([5, 3])]).toEqual([
      "",
      "4",
      "4, 3 veces",
      "5 y 3",
    ]);
  });
});

describe("the session", () => {
  const step = (kind: string, by: number | null, extra: Partial<BackgammonEvent> = {}) =>
    ({ index: 1, seat: by, events: [ev(kind, by, extra)], view: makeView() }) as BackgammonStepView;
  const moves = [
    { start: 13, end: 8, hit: false },
    { start: 6, end: 3, hit: false },
  ];

  it("gives a throw the time its dice need, less what the cup already shook", () => {
    const [full, shaken] = [null, 0.5].map((s) => stepBeat(step("tirar", 0), 0, s).ms);
    expect(shaken).toBeLessThan(full);
    expect(stepBeat(step("tirar", 1), 0).ms).toBeGreaterThan(full);
  });

  it("shows the rival's moves one by one, and one's own at once", () => {
    expect(stepBeat(step("mover", 0, { moves }), 0).ms).toBe(0);
    expect(stepBeat(step("mover", 1, { moves }), 0).ms).toBeGreaterThan(1000 * MOVE_S);
    expect(stepBeat(step("pasar", 1), 0).ms).toBeGreaterThan(1000);
  });

  it("needs no curtain on a shared device: nothing is hidden", () => {
    const game = new BackgammonSession("local.b", () => {});
    vi.spyOn(game, "refresh").mockResolvedValue();
    game.tokens = { 0: "a", 1: "b" };
    game.seat = 0;
    game.show(makeView({ to_act: 1 }));
    expect(game.seat).toBe(1);
    expect(game.revealed).toBe(true);
  });
});
