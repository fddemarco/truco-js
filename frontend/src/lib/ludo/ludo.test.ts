import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import LudoTable from "./LudoTable.svelte";
import { hopOf, LudoSession, paceAt, stepBeat } from "./session.svelte";
import { DROP_S, EATEN_S, FLIGHT_S, HOP_S, LIFT_S, ROLL_S } from "./show";
import { newsOf } from "./text";
import type { LudoEvent, LudoStepView, LudoView } from "./types";

// jsdom has no WebGL, so the table draws its flat board: the same promises as the 3D one.

const ev = (kind: string, extra: Partial<LudoEvent> = {}) =>
  ({ seat: null, kind, points: null, ...extra }) as LudoEvent;

const seat = (i: number, tokens: number[], arm = 2 * i) => ({
  seat: i,
  name: ["Ana", "Beto"][i],
  character: "roca" as const,
  marker: null,
  kind: i === 0 ? ("human" as const) : ("bot" as const),
  joined: true,
  online: true,
  forfeit_at: null,
  arm,
  tokens,
  home: tokens.filter((x) => x === 57).length,
});

function makeView(extra: Partial<LudoView> = {}): LudoView {
  const seats = extra.seats ?? [seat(0, [0, 0, 0, 0]), seat(1, [0, 0, 0, 0])];
  return {
    id: "g1",
    game: "ludo",
    version: 3,
    server_ms: 0,
    started: true,
    seats,
    score: seats.map((s) => s.home),
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [ev("reparto", { seat: 0 })],
    me: 0,
    step: 1,
    fichas: 4,
    barreras: true,
    premio: true,
    turn: 0,
    die: null,
    sixes: 0,
    moves: [],
    assisted: false,
    hint: null,
    winner: null,
    ranking: [],
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as LudoView;
}

/** A 6 with one token out on its salida and another further on. */
const choosing = (extra: Partial<LudoView> = {}) =>
  makeView({
    seats: [seat(0, [10, 0, 51, 0]), seat(1, [0, 0, 0, 0])],
    die: 6,
    moves: [
      { token: 0, end: 16, eats: 1 },
      { token: 1, end: 1, eats: 0 },
      { token: 2, end: 57, eats: 0 },
      { token: 3, end: 1, eats: 0 },
    ],
    ...extra,
  });

const idle = {
  home: 0,
  events: [] as LudoEvent[],
  busy: false,
  thinking: false,
  beatSeat: null as number | null,
};
function table(view: LudoView, beat: Partial<typeof idle> = {}) {
  const onRoll = vi.fn(async () => {});
  const onMove = vi.fn(async () => {});
  const made = render(LudoTable, { props: { ...idle, ...beat, view, onRoll, onMove } });
  return { onRoll, onMove, ...made };
}
const line = () => screen.getByTestId("line").textContent;
const button = (name: RegExp) =>
  within(screen.getByTestId("actions")).getByRole<HTMLButtonElement>("button", { name });
const die = () => screen.getByRole("button", { name: /^Dado:/ });
const picks = () =>
  within(screen.getByTestId("picks"))
    .getAllByRole("button")
    .map((b) => b.textContent);
const where = (token: string) =>
  screen
    .getByTestId("ludo-board")
    .querySelector(`[data-token="${token}"]`)!
    .getAttribute("transform");

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("a turn", () => {
  it("starts with the die: its button, the space bar or the die itself", async () => {
    const { onRoll } = table(makeView());
    expect(line()).toBe("Te toca: tirá el dado");
    expect(screen.queryByTestId("picks")).toBeNull();
    await fireEvent.click(button(/Tirar/));
    await fireEvent.keyDown(window, { key: " " });
    await fireEvent.click(die());
    expect(onRoll).toHaveBeenCalledTimes(3);
  });

  it("says so when the same player rolls again (L3.4)", () => {
    table(makeView({ events: [ev("mover", { seat: 0, token: 0, start: 1, end: 7, die: 6 })] }));
    expect(line()).toBe("Tirás otra vez");
  });

  it("waits while another player has the turn, and for a spectator", async () => {
    const { onRoll, unmount } = table(makeView({ to_act: 1 }));
    expect(line()).toBe("Juega Beto");
    expect(button(/Tirar/).disabled).toBe(true);
    await fireEvent.keyDown(window, { key: " " });
    expect(onRoll).not.toHaveBeenCalled();
    unmount();
    table(makeView({ me: null }));
    expect(screen.queryByTestId("actions")).toBeNull();
  });
});

describe("choosing a token", () => {
  it("says what each one would do, and marks where it would stop", async () => {
    const { onMove, onRoll } = table(choosing());
    expect(line()).toBe("Salió 6: elegí qué ficha mover");
    expect(picks()).toEqual([
      "Ficha 1: avanza 6 y come",
      "Ficha 2: sale de la casa",
      "Ficha 3: llega a la meta",
      "Ficha 4: sale de la casa",
    ]);
    expect(screen.getByTestId("ludo-board").querySelectorAll(".to")).toHaveLength(4);
    expect(button(/Tirar/).disabled).toBe(true);
    await fireEvent.keyDown(window, { key: " " });
    expect(onRoll).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole("button", { name: /^Ficha 3/ }));
    expect(onMove).toHaveBeenCalledWith(2);
  });

  it("takes its number on the keyboard, but only of one that can move", async () => {
    const { onMove } = table(choosing({ moves: [{ token: 0, end: 16, eats: 0 }] }));
    await fireEvent.keyDown(window, { key: "2" });
    expect(onMove).not.toHaveBeenCalled();
    await fireEvent.keyDown(window, { key: "1" });
    expect(onMove).toHaveBeenCalledWith(0);
  });

  it("sends one move at a time", async () => {
    const { onMove } = table(choosing());
    onMove.mockImplementation(() => new Promise((done) => setTimeout(done, 300)));
    await fireEvent.keyDown(window, { key: "1" });
    await fireEvent.keyDown(window, { key: "2" });
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("picks")).toBeNull();
  });

  it("shows the hint only when asked", async () => {
    table(choosing({ assisted: true, hint: 2 }));
    expect(line()).toBe("Salió 6: elegí qué ficha mover");
    await fireEvent.click(button(/Pista/));
    expect(line()).toBe("Pista: mové la que está marcada");
  });
});

describe("a move on screen", () => {
  it("tells the number only once the die lies still", async () => {
    const thrown = ev("tirar", { seat: 1, die: 4, seed: 7 });
    table(makeView({ to_act: 1, die: 4 }), {
      events: [thrown, ev("pasar", { seat: 1 })],
      busy: true,
      beatSeat: 1,
    });
    await vi.advanceTimersByTimeAsync(300);
    expect(line()).toBe("Tira Beto…");
    expect(die().getAttribute("aria-busy")).toBe("true");
    await vi.advanceTimersByTimeAsync(1000 * ROLL_S);
    expect(line()).toBe("Beto: 4, no puede mover y pasa");
    expect(die().getAttribute("aria-label")).toBe("Dado: 4");
  });

  it("walks the token, and then sends home the one it eats (L4.1)", async () => {
    // Ana's step 40 and Beto's step 14 are the same square: their salidas are 26 apart.
    const before = makeView({ seats: [seat(0, [37, 0, 0, 0]), seat(1, [14, 0, 0, 0])] });
    const after = makeView({ seats: [seat(0, [40, 0, 0, 0]), seat(1, [0, 0, 0, 0])] });
    const { rerender } = table(before);
    await vi.advanceTimersByTimeAsync(0);
    const [start, rival] = [where("0.0"), where("1.0")];
    const events = [
      ev("mover", { seat: 0, token: 0, start: 37, end: 40, die: 3 }),
      ev("comer", { seat: 0, target: 1, token: 0, start: 14 }),
    ];
    await rerender({ view: after, events, busy: true, beatSeat: 0 });
    await vi.advanceTimersByTimeAsync(1000 * HOP_S);
    expect(where("0.0")).not.toBe(start);
    expect(where("1.0")).toBe(rival); // not yet
    await vi.advanceTimersByTimeAsync(1000 * (3 * HOP_S + EATEN_S));
    expect(where("1.0")).not.toBe(rival);
    expect(line()).toBe("¡Ana se comió una ficha de Beto!");
  });

  it("puts the die down when the server refused the roll", async () => {
    const { onRoll } = table(makeView());
    onRoll.mockImplementation(() => new Promise((done) => setTimeout(done, 300)));
    await fireEvent.click(button(/Tirar/));
    expect(line()).toBe("Rueda el dado…");
    expect(button(/Tirar/).disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(400);
    expect(button(/Tirar/).disabled).toBe(false);
    expect(die().getAttribute("aria-busy")).toBe("false");
  });
});

describe("the players", () => {
  it("have their colour and how many got home, in words too", () => {
    table(makeView({ seats: [seat(0, [57, 57, 3, 0]), seat(1, [0, 0, 0, 0])] }));
    const names = within(screen.getByTestId("players"))
      .getAllByRole("listitem")
      .map((x) => x.getAttribute("aria-label"));
    expect(names).toEqual([
      "Ana, fichas rojas: 2 de 4 en la meta",
      "Beto, fichas amarillas: 0 de 4 en la meta",
    ]);
  });

  it("are ranked at the end (L7.2)", () => {
    const seats = [seat(0, [57, 57, 3, 0]), seat(1, [57, 57, 57, 57])];
    table(makeView({ seats, to_act: null, winner: 1, ranking: [1, 0], finished: true }));
    const end = screen.getByTestId("end");
    expect(end.textContent).toContain("¡Ganó Beto!");
    const rows = within(end).getAllByRole("listitem");
    expect(rows.map((r) => r.textContent?.replace(/\s+/g, " ").trim())).toEqual([
      "1 Beto 4 de 4 en la meta",
      "2 Ana 2 de 4 en la meta",
    ]);
  });
});

describe("the words for what happened", () => {
  const text = (...events: LudoEvent[]) => newsOf(events, makeView());
  it("tells the last thing worth telling", () => {
    const walk = ev("mover", { seat: 1, token: 0, start: 50, end: 57 });
    expect(text(walk)).toBeNull();
    expect(text(ev("mover", { seat: 1, token: 0, start: 0, end: 1 }))).toBe("Beto saca una ficha");
    expect(text(walk, ev("llegar", { seat: 1, token: 0 }))).toBe("Beto llevó una ficha a la meta");
  });

  it("tells a pass from a 6 that rolls again, and the third 6 (L3.4, L3.5)", () => {
    const rolled = (n: number) => ev("tirar", { seat: 1, die: n });
    expect(text(rolled(3), ev("pasar", { seat: 1 }))).toBe("Beto: 3, no puede mover y pasa");
    expect(text(rolled(6), ev("pasar", { seat: 1 }))).toContain("tira otra vez");
    expect(text(rolled(6), ev("tres_seises", { seat: 1 }))).toContain("Beto pierde el turno");
  });
});

describe("the session", () => {
  const step = (by: number | null, ...events: LudoEvent[]) =>
    ({ index: 1, seat: by, events, view: makeView() }) as unknown as LudoStepView;
  const pace = 1000 * paceAt(makeView());

  it("waits as long as the die rolls, less what it has shaken already", () => {
    const roll = (by: number) => step(by, ev("tirar", { seat: by, die: 2, seed: 1 }));
    const [mine, late] = [stepBeat(roll(0), 0), stepBeat(roll(0), 0, LIFT_S)];
    expect(mine.think).toBe(0);
    expect(mine.ms - late.ms).toBeCloseTo(pace * LIFT_S);
    expect(late.ms).toBeGreaterThan(pace * (DROP_S + FLIGHT_S));
    expect(stepBeat(roll(1), 0, LIFT_S).ms).toBeGreaterThan(mine.ms);
  });

  it("gives time to read why a turn was passed", () => {
    const rolled = ev("tirar", { seat: 1, die: 2, seed: 1 });
    const passed = stepBeat(step(1, rolled, ev("pasar", { seat: 1 })), 0);
    expect(passed.ms).toBeGreaterThan(stepBeat(step(1, rolled), 0).ms + 500);
  });

  it("waits a hop for each square, and for the ones sent home", () => {
    const walk = ev("mover", { seat: 0, token: 1, start: 4, end: 9 });
    const eaten = ev("comer", { seat: 0, target: 1, token: 2, start: 30 });
    expect(stepBeat(step(0, walk), 0).ms).toBeGreaterThan(pace * 5 * HOP_S);
    expect(stepBeat(step(0, walk, eaten), 0).ms).toBeGreaterThan(pace * (5 * HOP_S + EATEN_S));
    expect(hopOf([walk, eaten])).toEqual({
      seat: 0,
      token: 1,
      start: 4,
      end: 9,
      eaten: [{ seat: 1, token: 2, start: 30 }],
    });
  });

  it("hands a shared device over at once, without a curtain: nothing is hidden", () => {
    const game = new LudoSession("local.g", () => {});
    game.tokens = { 0: "a", 1: "b" };
    game.seat = 0;
    game.show(makeView({ to_act: 1 }));
    expect(game.seat).toBe(1);
    expect(game.view?.me).toBe(1);
    expect(game.revealed).toBe(true);
  });
});
