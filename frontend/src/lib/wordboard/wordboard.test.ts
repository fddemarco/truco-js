import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { i18n } from "$lib/i18n.svelte";
import { CENTRE as C } from "./board";
import { board, word } from "./course";
import WordboardTable from "./WordboardTable.svelte";
import { stepBeat, unknownWords } from "./session.svelte";
import { WORDBOARD } from "./setup";
import { eventText } from "./text";
import type { WordboardEvent, WordboardStepView, WordboardView } from "./types";

const ev = (kind: string, extra: Partial<WordboardEvent> = {}) =>
  ({ seat: null, kind, number: null, points: null, words: null, ...extra }) as WordboardEvent;

const seat = (i: number, extra = {}) => ({
  seat: i,
  name: ["Ana", "Beto"][i],
  character: "rock" as const,
  marker: null,
  kind: i === 0 ? ("human" as const) : ("bot" as const),
  joined: true,
  online: true,
  forfeit_at: null,
  tiles: 7,
  score: 0,
  left: [],
  adjustment: 0,
  ...extra,
});

function makeView(extra: Partial<WordboardView> = {}): WordboardView {
  return {
    id: "p1",
    game: "wordboard",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [seat(0), seat(1)],
    score: [0, 0],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [ev("deal", { seat: 0 })],
    me: 0,
    step: 1,
    language: "es",
    rows: board(),
    bag: 68,
    my_rack: ["S", "O", "L", "A", "R", "?", "K"],
    turn: 0,
    quiet: 0,
    quiet_limit: 4,
    last_play: null,
    assisted: false,
    hint: null,
    winners: [],
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as WordboardView;
}

function table(view: WordboardView, extra: { unknown?: string[] } = {}) {
  const onPlay = vi.fn(async () => extra.unknown ?? []);
  const onSwap = vi.fn(async () => {});
  const onPass = vi.fn(async () => {});
  const props = { events: [], busy: false, thinking: false, beatSeat: null };
  render(WordboardTable, { props: { ...props, view, onPlay, onSwap, onPass } });
  return { onPlay, onSwap, onPass };
}
const press = (...keys: string[]) =>
  keys.reduce<Promise<unknown>>(
    (all, key) => all.then(() => fireEvent.keyDown(window, { key })),
    tick(),
  );
const square = (row: number, col: number) =>
  document.querySelector<HTMLElement>(`[data-square="${row}-${col}"]`)!;
const tile = (letter: string) =>
  within(screen.getByTestId("rack")).getByRole("button", { name: letter });
const line = () => screen.getByTestId("line").textContent;
const play = () => screen.getByTestId<HTMLButtonElement>("play");

afterEach(() => (i18n.locale = "es"));

describe("putting a word down", () => {
  it("types it from the sun, says what it is worth and plays it", async () => {
    const { onPlay } = table(makeView());
    expect(play().disabled).toBe(true);
    await press("s", "o", "l");
    expect(line()).toBe("SOL 6");
    expect(screen.getByTestId("badge").textContent).toBe("6");
    expect(play().textContent).toContain("Jugar por 6");
    await press("Enter");
    expect(onPlay).toHaveBeenCalledWith(word("SOL", C, C).map((p) => expect.objectContaining(p)));
  });

  it("takes a tile and then a square, or a square and then tiles", async () => {
    table(makeView({ rows: board(word("SOLAR", C, C - 2)) }));
    await fireEvent.click(tile("L"));
    expect(tile("L").getAttribute("aria-pressed")).toBe("true");
    await fireEvent.click(square(C + 1, C - 2));
    expect(square(C + 1, C - 2).textContent).toContain("L");
    await fireEvent.click(square(C + 1, C - 2)); // again: back to the rack
    expect(line()).toBe("Te toca");
    await fireEvent.click(square(C - 1, C - 1)); // over the O: down through it
    await fireEvent.click(tile("S"));
    await fireEvent.click(tile("L"));
    expect(line()).toMatch(/^SOL /);
  });

  it("says why it isn't a play yet, and won't send it", async () => {
    const { onPlay } = table(makeView());
    await fireEvent.click(square(0, 0));
    await press("s", "o", "Enter");
    expect(line()).toBe("La primera palabra pasa por el sol");
    expect(onPlay).not.toHaveBeenCalled();
    await press("Escape");
    expect(line()).toBe("Te toca");
  });

  it("asks which letter a joker is", async () => {
    table(makeView());
    await fireEvent.click(tile("comodín"));
    await fireEvent.click(square(C, C));
    const ask = screen.getByRole("dialog", { name: "¿Qué letra es el comodín?" });
    await fireEvent.click(within(ask).getByRole("button", { name: "Ñ" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(square(C, C).textContent).toContain("Ñ");
  });

  it("names the words the dictionary refused until something moves (P5.1)", async () => {
    table(makeView(), { unknown: ["SLO"] });
    await press("s", "l", "o", "Enter");
    await vi.waitFor(() => expect(line()).toBe("SLO no está en el diccionario"));
    await press("Backspace");
    expect(line()).toBe("SL 4");
  });

  it("drags a tile to a square", async () => {
    table(makeView());
    document.elementFromPoint = () => square(C, C);
    const at = (x: number) => ({ button: 0, clientX: x, clientY: 0, pointerType: "mouse" });
    await fireEvent.pointerDown(tile("S"), at(0));
    await fireEvent.pointerMove(window, at(50));
    await fireEvent.pointerUp(window, at(50));
    expect(square(C, C).textContent).toContain("S");
  });
});

describe("the other turns", () => {
  it("changes the tiles chosen (P4.5)", async () => {
    const { onSwap } = table(makeView({ bag: 1 }));
    await fireEvent.click(screen.getByRole("button", { name: "Cambiar" }));
    await fireEvent.click(tile("K"));
    await fireEvent.click(tile("R")); // only one left in the bag
    await fireEvent.click(screen.getByRole("button", { name: "Cambiar 1" }));
    expect(onSwap).toHaveBeenCalledWith(["K"]);
  });

  it("can't change with the bag empty, but can pass", async () => {
    const { onPass } = table(makeView({ bag: 0 }));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Cambiar" }).disabled).toBe(true);
    await fireEvent.click(screen.getByRole("button", { name: "Pasar" }));
    expect(onPass).toHaveBeenCalledOnce();
  });

  it("lets a player try tiles while others play, without sending", async () => {
    const { onPlay } = table(makeView({ to_act: 1 }));
    await press("s", "o", "l", "Enter");
    expect(line()).toBe("SOL 6");
    expect(play().disabled).toBe(true);
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("keeps the hint behind its button", async () => {
    const hint = { word: "SOLAR", points: 10, tiles: word("SOLAR", C, C - 2), change: [] };
    table(makeView({ assisted: true, hint }));
    expect(line()).toBe("Te toca");
    await fireEvent.click(screen.getByRole("button", { name: "Pista" }));
    expect(line()).toBe("Pista: SOLAR, 10 puntos");
    expect(document.querySelectorAll(".hinted")).toHaveLength(5);
  });
});

describe("the table around it", () => {
  it("gives a spectator no rack and no buttons", () => {
    table(makeView({ me: null, my_rack: [] }));
    expect(screen.queryByTestId("rack")).toBeNull();
    expect(screen.queryByTestId("actions")).toBeNull();
    expect(square(C, C)).toBeNull();
  });

  it("shows who won and what the tiles left took (P7.3)", () => {
    table(
      makeView({
        seats: [
          seat(0, { score: 105, adjustment: 5 }),
          seat(1, { score: 90, left: ["D"], adjustment: -5 }),
        ],
        to_act: null,
        winners: [0],
        finished: true,
        events: [ev("fin", { seat: 0, points: [5, -5] }), ev("result", { points: [105, 90] })],
      }),
    );
    const end = screen.getByTestId("end");
    expect(end.textContent).toContain("¡Partida para Ana!");
    expect(end.textContent).toContain("Ana se quedó sin fichas");
    expect(screen.getByTestId("result-1").textContent).toContain("−5");
  });

  it("names everyone who tied (P7.4)", () => {
    table(makeView({ to_act: null, winners: [0, 1], finished: true }));
    expect(screen.getByTestId("end").textContent).toContain("Empate: Ana, Beto");
  });
});

describe("the words for what happened", () => {
  it("has a line for each event", () => {
    const text = (e: WordboardEvent) => eventText(e, makeView());
    expect(text(ev("play", { seat: 1, words: ["SOL", "LA"], points: [9] }))).toBe(
      "Beto: SOL + LA, 9",
    );
    expect(text(ev("swap", { seat: 1, number: 1 }))).toBe("Beto cambia una ficha");
    expect(text(ev("swap", { seat: 1, number: 3 }))).toBe("Beto cambia 3 fichas");
    expect(text(ev("pass", { seat: 0 }))).toBe("Ana pasa");
    expect(text(ev("fin"))).toBe("Dos vueltas sin palabras: se terminó");
    expect(text(ev("result"))).toBeNull();
  });
});

describe("the session's beats", () => {
  const step = (kind: string, by: number | null) =>
    ({ index: 1, seat: by, events: [ev(kind)], view: makeView() }) as unknown as WordboardStepView;

  it("shows our own turn at once and gives time to read the others'", () => {
    expect(stepBeat(step("play", 0), 0).ms).toBe(0);
    const other = stepBeat(step("play", 1), 0);
    expect(other.think).toBeGreaterThan(0);
    expect(other.ms).toBeGreaterThan(stepBeat(step("pass", 1), 0).ms);
    expect(stepBeat(step("deal", null), 0).think).toBe(0);
  });

  it("reads the refused words out of the server's answer", () => {
    expect(unknownWords({ detail: "not in the dictionary: SLO, AX" })).toEqual(["SLO", "AX"]);
    expect(unknownWords({ detail: "not your turn" })).toBeNull();
  });
});

describe("its setup", () => {
  it("starts in the app's language, which the words can differ from", () => {
    localStorage.clear();
    expect(WORDBOARD.load().options).toMatchObject({ language: "es", players: 2 });
    i18n.locale = "en";
    expect(WORDBOARD.load().options).toMatchObject({ language: "en" });
    WORDBOARD.save({ options: { ...WORDBOARD.load().options, language: "es" }, bots: {} });
    expect(WORDBOARD.load().options).toMatchObject({ language: "es" });
  });
});
