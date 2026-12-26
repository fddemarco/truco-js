import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import CasitaTable from "./CasitaTable.svelte";
import { flightsOf, type Box } from "./flights";
import { stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText, stepText } from "./text";
import { arrange, type Card, type CasitaEvent, type CasitaView } from "./types";

const c = (number: number, suit: string) => ({ number, suit, effect: null, shown_as: null });
const ev = (kind: string, extra: Partial<CasitaEvent> = {}) =>
  ({
    seat: null,
    kind,
    card: null,
    cards: null,
    number: null,
    target: null,
    team: null,
    ...extra,
  }) as CasitaEvent;

const seat = (i: number, casita = 0, top: Card | null = null) => ({
  seat: i,
  name: ["Ana", "Beto", "Caro"][i],
  character: "roca" as const,
  marker: null,
  kind: i === 0 ? ("human" as const) : ("bot" as const),
  joined: true,
  online: true,
  forfeit_at: null,
  cards: 3,
  casita,
  top,
});

const oro5 = c(5, "oro");
const rey = c(12, "copa");

function makeView(extra: Partial<CasitaView> = {}): CasitaView {
  return {
    id: "c1",
    game: "casita",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [seat(0, 3, c(5, "basto")), seat(1, 6, c(5, "copa")), seat(2)],
    score: [0, 0, 0],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [ev("reparto", { seat: 1, cards: [oro5] })],
    me: 0,
    step: 5,
    target: 1,
    hand_number: 1,
    dealer: 2,
    table: [c(5, "espada"), c(12, "oro"), c(3, "basto")],
    my_cards: [oro5, rey, c(1, "oro")],
    stock: 18,
    last_taker: 1,
    moves: [
      { kind: "levantar", card: oro5, target: null },
      { kind: "agregar", card: oro5, target: null },
      { kind: "robar", card: oro5, target: 1 },
      { kind: "levantar", card: rey, target: null },
    ],
    assisted: false,
    hint: null,
    last_hand: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as CasitaView;
}

function table(view: CasitaView, beat: Record<string, unknown> = {}) {
  const onPlay = vi.fn(async () => {});
  const idle = { events: [], busy: false, thinking: false, beatSeat: null };
  render(CasitaTable, { props: { ...idle, ...beat, view, onPlay } as never });
  return onPlay;
}
const inHand = (name: RegExp) =>
  within(screen.getByTestId("my-hand")).getByRole("button", { name });
const prompt = () => screen.getByTestId("prompt").textContent?.trim();

describe("the casita robada table", () => {
  it("plays a card that does one thing with one tap", async () => {
    const onPlay = table(makeView());
    expect(prompt()).toContain("Te toca");
    await fireEvent.click(inHand(/12 de copas/));
    expect(onPlay).toHaveBeenCalledWith({ kind: "levantar", card: rey, target: null });
  });

  it("asks where a card goes when it could do more, on the places themselves", async () => {
    const onPlay = table(makeView());
    await fireEvent.click(inHand(/5 de oros/));
    expect(onPlay).not.toHaveBeenCalled();
    expect(prompt()).toContain("¿Qué hacés con el 5 de oros?");
    expect(screen.getByRole("button", { name: /Levantar de la mesa/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Agregar el 5 de oros/ })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /Robarle la casita a Beto/ }));
    expect(onPlay).toHaveBeenCalledWith({ kind: "robar", card: oro5, target: 1 });
  });

  it("lets go of a card on a second tap or Escape", async () => {
    const onPlay = table(makeView());
    const five = inHand(/5 de oros/);
    await fireEvent.click(five);
    expect(five.getAttribute("aria-pressed")).toBe("true");
    await fireEvent.click(five);
    expect(five.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.keyDown(window, { key: "1" });
    expect(five.getAttribute("aria-pressed")).toBe("true");
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(five.getAttribute("aria-pressed")).toBe("false");
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("plays from the keyboard, and only what is legal", async () => {
    const onPlay = table(makeView());
    await fireEvent.keyDown(window, { key: "3" });
    expect((inHand(/1 de oros/) as HTMLButtonElement).disabled).toBe(true);
    expect(onPlay).not.toHaveBeenCalled();
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPlay).toHaveBeenCalledOnce();
  });

  it("sends one move while the last is on its way", async () => {
    let arrive = () => {};
    const onPlay = vi.fn(() => new Promise<void>((done) => (arrive = done)));
    const props = { events: [], busy: false, thinking: false, beatSeat: null };
    render(CasitaTable, { props: { ...props, view: makeView(), onPlay } });
    await fireEvent.click(inHand(/12 de copas/));
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPlay).toHaveBeenCalledOnce();
    arrive();
  });

  it("says when a card has to be left on the table", () => {
    const moves = [oro5, rey].map((card) => ({ kind: "tirar" as const, card, target: null }));
    table(makeView({ moves }));
    expect(prompt()).toContain("No podés llevarte nada");
  });

  it("shows each casita: how many cards and the one on top", () => {
    table(makeView());
    expect(screen.getByRole("img", { name: /Casita de Beto: 6 cartas.*5 de copas/ })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Caro no tiene casita" })).toBeTruthy();
    expect(screen.getByTestId("mazo").textContent).toContain("18");
  });

  it("lets nothing be played out of turn, or by a spectator", async () => {
    const onPlay = table(makeView({ to_act: 1, moves: [] }));
    expect(prompt()).toBe("Juega Beto");
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("seats everyone across for a spectator", () => {
    table(makeView({ me: null, my_cards: [], moves: [] }));
    expect(screen.queryByTestId("my-hand")).toBeNull();
    expect(screen.getByTestId("seat-0")).toBeTruthy();
  });

  it("marks the hint in assisted mode", () => {
    const hint = { kind: "robar" as const, card: oro5, target: 1 };
    table(makeView({ assisted: true, hint }));
    expect(screen.getByTestId("hint").textContent).toContain("Robarle la casita a Beto");
    expect(screen.getAllByTestId("hint-card")).toHaveLength(1);
  });

  it("tells a robbery to whoever suffers it", () => {
    const robar = ev("robar", { seat: 1, target: 0, card: c(5, "copa"), number: 3 });
    table(makeView({ to_act: 2 }), { events: [robar, ev("reparto", { seat: 2 })], busy: true });
    expect(screen.getByText("¡Beto te robó la casita! (3)")).toBeTruthy();
    expect(screen.getByTestId("house-0").className).toContain("robbed");
  });

  it("shows who has the most cards between hands, and the hands won", () => {
    table(
      makeView({
        to_act: null,
        target: 2,
        score: [0, 1, 0],
        last_hand: { cards: [12, 20, 8], winner: 1 },
        moves: [],
        my_cards: [],
      }),
    );
    expect(screen.getByRole("heading", { name: "La mano es de Beto" })).toBeTruthy();
    const rows = within(screen.getByTestId("result")).getAllByRole("listitem");
    expect(rows.map((r) => r.getAttribute("data-testid"))).toEqual([
      "result-1",
      "result-0",
      "result-2",
    ]);
    expect(rows[0].textContent).toContain("Manos ganadas: 1 de 2");
    expect(screen.getByTestId("score").textContent).toContain("Beto");
  });

  it("says a tie is played again, and who won the partida", () => {
    const over = { to_act: null, moves: [], my_cards: [] };
    table(makeView({ ...over, last_hand: { cards: [16, 16, 8], winner: null } }));
    expect(screen.getByText("Empate en 16 cartas: se juega otra mano")).toBeTruthy();
    document.body.innerHTML = "";
    const last_hand = { cards: [22, 10, 8], winner: 0 };
    table(makeView({ ...over, last_hand, winner: 0, finished: true }));
    expect(screen.getByText("¡Ana gana la partida!")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/casita",
    );
  });
});

describe("the table's places", () => {
  const [a, b, d, e] = [c(1, "oro"), c(2, "oro"), c(3, "oro"), c(4, "oro")];

  it("keeps every card where it is, and fills the first place left free", () => {
    const start = arrange([], [a, b, d]);
    expect(start).toEqual([a, b, d]);
    const taken = arrange(start, [a, d]);
    expect(taken).toEqual([a, null, d]);
    expect(arrange(taken, [a, d, e])).toEqual([a, e, d]);
    expect(arrange(taken, [a])).toEqual([a]);
    expect(arrange([a, b], [d, e])).toEqual([d, e]);
  });
});

describe("cards on their way", () => {
  const at = (x: number): Box => ({ x, y: 0, width: 10 });
  const before = new Map([
    ["house:0", at(1)],
    ["house:1", at(2)],
    ["hand:1", at(3)],
    ["card:7-oro", at(4)],
    ["card:7-copa", at(5)],
  ]);
  const after = new Map([
    ["house:0", at(10)],
    ["house:1", at(20)],
    ["card:4-oro", at(30)],
  ]);
  const move = (events: CasitaEvent[]) =>
    flightsOf(events, before, after).map((f) => [f.id, f.from.x, f.to.x, f.pile]);

  it("sends a stolen casita across, and the card that stole it", () => {
    const robar = ev("robar", { seat: 1, target: 0, card: c(5, "oro") });
    expect(move([robar])).toEqual([
      ["5-oro", 1, 20, true],
      ["5-oro", 3, 20, false],
    ]);
  });

  it("sends the table's cards and one's own from their place", () => {
    const levantar = ev("levantar", { seat: 0, card: c(7, "oro"), cards: [c(7, "copa")] });
    expect(move([levantar])).toEqual([
      ["7-copa", 5, 10, false],
      ["7-oro", 4, 10, false],
    ]);
  });

  it("sends a card that stays to its place on the table, and nothing for a deal", () => {
    expect(move([ev("tirar", { seat: 1, card: c(4, "oro") })])).toEqual([["4-oro", 3, 30, false]]);
    expect(move([ev("reparto", { seat: 1 }), ev("fin_mano")])).toEqual([]);
    expect(flightsOf([ev("agregar", { seat: 1, card: c(4, "oro") })], new Map(), after)).toEqual(
      [],
    );
  });
});

describe("casita robada's words and beats", () => {
  it("has a line for each event", () => {
    const view = makeView();
    const card = c(7, "oro");
    const say = (kind: string, extra = {}) => eventText(ev(kind, { seat: 1, ...extra }), view);
    expect(say("reparto", { cards: [card] })).toBe("Reparte Beto");
    expect(say("levantar", { card, cards: [c(7, "copa")] })).toBe(
      "Beto se lleva 2 cartas con el 7 de oros",
    );
    expect(say("robar", { card, target: 2, number: 4 })).toBe(
      "¡Beto le roba la casita a Caro! (4)",
    );
    expect(say("agregar", { card })).toBe("Beto agrega el 7 de oros a su casita");
    expect(say("tirar", { card })).toBe("Beto tira el 7 de oros");
    expect(say("resultado", { team: 2 })).toBe("¡Caro gana la partida!");
    expect(say("fin_mano")).toBeNull();
  });

  it("says what was played rather than the deal after it", () => {
    const view = makeView();
    const tirar = ev("tirar", { seat: 1, card: c(4, "oro") });
    expect(stepText([tirar, ev("reparto", { seat: 2 })], view)).toBe("Beto tira el 4 de oros");
    expect(stepText([ev("reparto", { seat: 2 })], view)).toBe("Se reparten tres cartas más");
    expect(stepText([], view)).toBe("");
  });

  it("gives others a moment to think and a robbery more time, within the server's wait", () => {
    const view = makeView();
    const beat = (kind: string, seat: number | null, more: string[] = []) =>
      stepBeat({ index: 1, seat, events: [kind, ...more].map((k) => ev(k)), view }, 0);
    expect(beat("tirar", 0).think).toBe(0);
    expect(beat("tirar", 1).think).toBe(TIMES.think.ms);
    expect(beat("robar", 0).ms).toBeGreaterThan(beat("levantar", 0).ms);
    expect(beat("reparto", null).think).toBe(0);
    // SHOW_MS in backend/app/games/casita/session.py
    for (const kind of ["tirar", "robar", "levantar"])
      expect(beat(kind, 1, ["fin_mano"]).ms).toBeLessThanOrEqual(2000);
  });
});
