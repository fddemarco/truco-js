import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import GeneralaTable from "./GeneralaTable.svelte";
import { points } from "./rules";
import { GeneralaSession, stepBeat } from "./session.svelte";
import { TOSS_S } from "$lib/stage/dice/toss";
import { boxLabel, eventText } from "./text";
import type { Box, GeneralaEvent, GeneralaStepView, GeneralaView } from "./types";

// jsdom has no WebGL, so the table draws its flat dice: the same promises as the 3D one.

const ev = (kind: string, extra: Partial<GeneralaEvent> = {}) =>
  ({ seat: null, kind, points: null, box: null, ...extra }) as GeneralaEvent;

const BOXES: Box[] = [
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "escalera",
  "full",
  "poker",
  "generala",
  "doble",
];
type Sheet = Partial<Record<Box, number>>;
const seat = (i: number, sheet: Sheet = {}) => ({
  seat: i,
  name: ["Ana", "Beto", "Caro"][i],
  character: "roca" as const,
  marker: null,
  kind: i === 0 ? ("human" as const) : ("bot" as const),
  joined: true,
  online: true,
  forfeit_at: null,
  sheet,
  total: Object.values(sheet).reduce((a, b) => a + b, 0),
});

function makeView(extra: Partial<GeneralaView> = {}): GeneralaView {
  const seats = extra.seats ?? [seat(0), seat(1)];
  const dice = extra.dice ?? [];
  const free = BOXES.filter((b) => seats[extra.to_act ?? 0]?.sheet[b] === undefined);
  return {
    id: "g1",
    game: "generala",
    version: 3,
    server_ms: 0,
    started: true,
    seats,
    score: seats.map((s) => s.total),
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [ev("reparto", { seat: 0 })],
    me: 0,
    step: 1,
    doble: true,
    boxes: BOXES,
    turn: 0,
    dice,
    kept: [],
    rolls: dice.length ? 1 : 0,
    rolls_left: dice.length ? 2 : 3,
    worth: dice.length ? Object.fromEntries(free.map((b) => [b, points(b, dice)])) : {},
    assisted: false,
    hint: null,
    servida: null,
    winners: [],
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as GeneralaView;
}

const idle = { events: [] as GeneralaEvent[], busy: false, thinking: false, beatSeat: null };
function table(view: GeneralaView, beat: Partial<Record<keyof typeof idle, unknown>> = {}) {
  const onRoll = vi.fn(async () => {});
  const onWrite = vi.fn(async () => {});
  const made = render(GeneralaTable, {
    props: { ...idle, ...beat, view, onRoll, onWrite } as never,
  });
  return { onRoll, onWrite, ...made };
}
const line = () => screen.getByTestId("line").textContent;
const button = (name: RegExp) =>
  within(screen.getByTestId("actions")).getByRole<HTMLButtonElement>("button", { name });
const die = (i: number) => screen.getByRole("button", { name: new RegExp(`^Dado ${i}:`) });
const box = (name: string) =>
  within(screen.getByTestId("boxes")).getByRole<HTMLButtonElement>("button", {
    name: new RegExp(`^${name}:`),
  });

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("a turn", () => {
  it("starts with a roll of all five", async () => {
    const { onRoll } = table(makeView());
    expect(line()).toBe("Te toca: tirá los dados");
    expect(button(/Anotar/).disabled).toBe(true);
    await fireEvent.click(button(/Tirar/));
    expect(onRoll).toHaveBeenCalledWith([]);
  });

  it("keeps the dice tapped and rolls the others (G3.2)", async () => {
    const { onRoll } = table(makeView({ dice: [6, 2, 6, 1, 3] }));
    await fireEvent.click(die(3));
    await fireEvent.click(die(2));
    await fireEvent.click(die(1));
    await fireEvent.click(die(2)); // back again
    expect(die(1).getAttribute("aria-pressed")).toBe("true");
    expect(die(2).getAttribute("aria-pressed")).toBe("false");
    expect(button(/Tirar/).textContent).toContain("te quedan 2");
    await fireEvent.click(button(/Tirar/));
    expect(onRoll).toHaveBeenCalledWith([0, 2]);
  });

  it("starts from the dice kept before, which can be let go (G3.3)", async () => {
    const { onRoll } = table(
      makeView({ dice: [6, 2, 6, 1, 3], kept: [0, 2], rolls: 2, rolls_left: 1 }),
    );
    await fireEvent.keyDown(window, { key: "1" });
    await fireEvent.keyDown(window, { key: " " });
    expect(onRoll).toHaveBeenCalledWith([2]);
  });

  it("needs a die to roll, and stops after the third (G3.2)", async () => {
    const { unmount } = table(makeView({ dice: [6, 2, 6, 1, 3], kept: [0, 1, 2, 3, 4] }));
    expect(button(/Tirar/).disabled).toBe(true);
    unmount();
    const { onRoll } = table(makeView({ dice: [6, 2, 6, 1, 3], rolls: 3, rolls_left: 0 }));
    expect(line()).toBe("Elegí una casilla");
    await fireEvent.click(die(1));
    expect(die(1).getAttribute("aria-pressed")).toBe("false");
    await fireEvent.keyDown(window, { key: " " });
    expect(onRoll).not.toHaveBeenCalled();
  });
});

describe("writing a box", () => {
  it("chooses it first and writes it with the button", async () => {
    const { onWrite } = table(makeView({ dice: [6, 2, 6, 1, 3] }));
    expect(box("Seises").textContent).toContain("12");
    await fireEvent.click(box("Seises"));
    expect(line()).toBe("Seises: 12 puntos");
    expect(onWrite).not.toHaveBeenCalled();
    await fireEvent.click(button(/Anotar/));
    expect(onWrite).toHaveBeenCalledWith("seis");
  });

  it("says when a box would be crossed out (G6.3)", async () => {
    const { onWrite } = table(makeView({ dice: [6, 2, 6, 1, 3] }));
    await fireEvent.click(box("Full"));
    expect(line()).toBe("Full no suma nada: queda en 0");
    await fireEvent.click(button(/Tachar/));
    expect(onWrite).toHaveBeenCalledWith("full");
  });

  it("offers only the open ones (G6.2), here and on everyone's sheet", async () => {
    table(makeView({ seats: [seat(0, { seis: 18, full: 0 }), seat(1)], dice: [6, 2, 6, 1, 3] }));
    expect(box("Seises").disabled).toBe(true);
    expect(box("Full").textContent).toContain("✗");
    const sheet = screen.getByTestId("planilla");
    expect(within(sheet).getByTestId("cell-0-full").textContent?.trim()).toBe("✗");
    expect(within(sheet).getByTestId("total-0").textContent).toBe("18");
    await fireEvent.click(within(sheet).getByRole("button", { name: /^Treses/ }));
    expect(line()).toBe("Treses: 3 puntos");
  });

  it("writes nothing before the first roll or on another's turn", () => {
    table(makeView({ to_act: 1, dice: [6, 6, 6, 1, 1] }));
    expect(line()).toBe("Juega Beto");
    expect(button(/Tirar/).disabled).toBe(true);
    expect(box("Seises").disabled).toBe(true);
    // Their options show on their column, to follow the game.
    expect(screen.getByTestId("cell-1-full").textContent).toContain("30");
  });
});

describe("a throw", () => {
  const thrown = ev("tirar", { seat: 1, dice: [5, 5, 2, 5, 1], kept: [0], seed: 7 });
  const beat = { events: [thrown], busy: true, beatSeat: 1 };

  it("tells the numbers only once the dice lie still", async () => {
    table(makeView({ to_act: 1, dice: [5, 5, 2, 5, 1], kept: [0] }), beat);
    await vi.advanceTimersByTimeAsync(500);
    expect(line()).toBe("Tira Beto…");
    expect(screen.getByTestId("cell-1-cinco").textContent?.trim()).toBe("");
    await vi.advanceTimersByTimeAsync(1000 * TOSS_S);
    expect(line()).toBe("Beto: 5 5 2 5 1");
    expect(screen.getByTestId("cell-1-cinco").textContent).toContain("15");
    const shown = [1, 2, 3, 4, 5].map((i) => die(i).getAttribute("aria-label")!.at(-1));
    expect(shown.join("")).toBe("55251");
  });

  it("puts the dice back when the server refused it", async () => {
    const { onRoll } = table(makeView({ dice: [6, 2, 6, 1, 3] }));
    onRoll.mockImplementation(() => new Promise((done) => setTimeout(done, 300)));
    await fireEvent.click(button(/Tirar/));
    expect(button(/Tirar/).disabled).toBe(true);
    await vi.advanceTimersByTimeAsync(400);
    expect(button(/Tirar/).disabled).toBe(false);
    expect(die(1).getAttribute("aria-label")).toBe("Dado 1: 6");
  });
});

describe("the hint", () => {
  it("sets the dice aside, or chooses the box", async () => {
    const hint = { box: null, keep: [0, 2] };
    const { unmount } = table(makeView({ dice: [6, 2, 6, 1, 3], assisted: true, hint }));
    await fireEvent.click(button(/Pista/));
    expect(line()).toBe("Pista: guardá 6 6 y tirá");
    expect(die(3).getAttribute("aria-pressed")).toBe("true");
    unmount();
    table(makeView({ dice: [6, 6, 6, 6, 3], assisted: true, hint: { box: "poker", keep: [] } }));
    await fireEvent.click(button(/Pista/));
    expect(line()).toBe("Póker: 40 puntos");
  });
});

describe("the end", () => {
  const end = () => screen.getByTestId("game-over");

  it("shows who won, what stood out and every sheet", () => {
    const seats = [seat(0, { full: 30, uno: 0 }), seat(1, { poker: 45 })];
    table(makeView({ seats, to_act: null, winners: [1], finished: true }));
    expect(screen.getByRole("heading", { name: "Perdiste" })).toBeTruthy();
    expect(screen.getByTestId("end-casilla").textContent).toContain("Beto anotó 45 en Póker");
    expect(screen.getByTestId("end-servidas").textContent).toContain("Beto sacó 1");
    expect(screen.getByTestId("end-tachadas").textContent).toContain("Ana tachó 1");
    expect(screen.queryByTestId("end-generalas")).toBeNull();
    expect(screen.getByRole("tab", { name: "Planilla" })).toBeTruthy();
    expect(within(end()).getByTestId("total-1").textContent).toBe("45");
  });

  it("says a generala servida won it (G5.2), and who tied (G7.3)", () => {
    const over = { to_act: null, finished: true };
    const { unmount } = table(makeView({ ...over, winners: [0], servida: 0 }));
    expect(end().textContent).toContain("Generala servida");
    unmount();
    table(makeView({ ...over, winners: [0, 1] }));
    expect(end().textContent).toContain("Empate: Ana, Beto");
  });

  it("gives a spectator no buttons, and everyone's sheet a tap away", async () => {
    table(makeView({ me: null, dice: [1, 2, 3, 4, 6] }));
    expect(screen.queryByTestId("actions")).toBeNull();
    await fireEvent.click(screen.getByTestId("scores"));
    expect(
      within(screen.getByRole("dialog", { name: "Planilla" })).getByTestId("planilla"),
    ).toBeTruthy();
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("the words for what happened", () => {
  it("has a line for each event", () => {
    const text = (e: GeneralaEvent) => eventText(e, makeView());
    expect(text(ev("anotar", { seat: 1, box: "escalera", points: [25] }))).toBe(
      "Beto anota 25 en Escalera",
    );
    expect(text(ev("anotar", { seat: 1, box: "uno", points: [0] }))).toBe("Beto tacha Unos");
    expect(text(ev("servida", { seat: 0 }))).toBe("¡Generala servida de Ana!");
    expect(text(ev("resultado"))).toBeNull();
    expect(boxLabel("cinco")).toBe("5");
  });
});

describe("the session", () => {
  const step = (kind: string, by: number | null, index = 1) =>
    ({ index, seat: by, events: [ev(kind)], view: makeView() }) as unknown as GeneralaStepView;

  it("waits as long as the dice roll", () => {
    const mine = stepBeat(step("tirar", 0), 0);
    expect(mine.ms).toBeCloseTo(1000 * TOSS_S);
    expect(mine.think).toBe(0);
    // What was shaken while the server answered is already gone.
    expect(stepBeat(step("tirar", 0), 0, 0.4).ms).toBeCloseTo(1000 * (TOSS_S - 0.4));
    const theirs = stepBeat(step("tirar", 1), 0, 0.4);
    expect(theirs.ms).toBeGreaterThan(1000 * TOSS_S + theirs.think);
  });

  it("shows our own box at once and gives time to read the others'", () => {
    expect(stepBeat(step("anotar", 0), 0).ms).toBe(0);
    expect(stepBeat(step("anotar", 1), 0).ms).toBeGreaterThan(1000);
    expect(stepBeat(step("reparto", null), 0).think).toBe(0);
  });

  it("never draws a curtain: nothing on this table is hidden", () => {
    const game = new GeneralaSession("local.g", () => {});
    game.tokens = { 0: "a", 1: "b" };
    game.seat = 0;
    game.show(makeView({ to_act: 1 }));
    expect(game.seat).toBe(1);
    expect(game.revealed).toBe(true);
  });
});
