import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import ChanchoTable from "./ChanchoTable.svelte";
import { otherHandDown, stepBeat } from "./session.svelte";
import { eventText, numberName } from "./text";
import type { ChanchoEvent, ChanchoStepView, ChanchoView } from "./types";

const c = (number: number, suit: string) => ({ number, suit, effect: null, shown_as: null });
const ev = (kind: string, extra: Partial<ChanchoEvent> = {}): ChanchoEvent => ({
  seat: null,
  kind,
  card: null,
  cards: null,
  number: null,
  points: null,
  upheld: null,
  stakes: null,
  tantos: null,
  source: null,
  hand_kind: null,
  power: null,
  target: null,
  team: null,
  words: null,
  ...extra,
});

const NAMES = ["Ana", "Beto", "Caro", "Dani"];

function seat(i: number, extra = {}) {
  return {
    seat: i,
    name: NAMES[i],
    character: "roca" as const,
    marker: null,
    kind: i === 0 ? ("human" as const) : ("bot" as const),
    joined: true,
    online: true,
    forfeit_at: null,
    cards: 4,
    letters: 0,
    out: false,
    chose: false,
    planted: false,
    ...extra,
  };
}

function makeView(extra: Partial<ChanchoView> = {}): ChanchoView {
  return {
    id: "c1",
    game: "chancho",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [0, 1, 2, 3].map((i) => seat(i)),
    score: [0, 0, 0, 0],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [],
    me: 0,
    step: 2,
    word: "CHANCHO",
    eliminacion: false,
    numbers: [1, 2, 3, 4],
    hand_number: 1,
    dealer: 3,
    my_cards: [c(1, "oro"), c(1, "copa"), c(2, "basto"), c(3, "espada")],
    my_choice: null,
    passing: true,
    passes: 0,
    race: null,
    last_round: null,
    assisted: false,
    hint: null,
    chanchos: [],
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as ChanchoView;
}

function table(view: ChanchoView, events: ChanchoEvent[] = [], busy = false) {
  const onPass = vi.fn();
  const onChancho = vi.fn();
  render(ChanchoTable, { props: { view, events, busy, onPass, onChancho } });
  return { onPass, onChancho };
}

describe("the chancho va table", () => {
  it("passes the card tapped, and asks for one first", async () => {
    const { onPass } = table(makeView());
    expect(screen.getByText("Elegí la carta que pasás a la izquierda")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /2 de bastos/ }));
    expect(onPass).toHaveBeenCalledWith(c(2, "basto"));
  });

  it("marks the chosen card and doesn't send it again", async () => {
    const { onPass } = table(makeView({ my_choice: c(3, "espada") }));
    const card = screen.getByRole("button", { name: /3 de espadas/ });
    expect(card.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Pasás el 3 de espadas: esperando a los demás")).toBeTruthy();
    await fireEvent.click(card);
    expect(onPass).not.toHaveBeenCalled();
  });

  it("picks a card with the number keys and puts the hand down with the space bar", async () => {
    const { onPass, onChancho } = table(makeView());
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPass).toHaveBeenCalledWith(c(1, "copa"));
    await fireEvent.keyDown(window, { key: " ", code: "Space" });
    expect(onChancho).toHaveBeenCalledOnce();
  });

  it("puts the hand down with the big button, even without four (a falsa is the player's risk)", async () => {
    const { onChancho } = table(makeView());
    await fireEvent.click(screen.getByTestId("chancho-button"));
    expect(onChancho).toHaveBeenCalledOnce();
  });

  it("shows the race and asks to follow once another hand is down", async () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { planted: i === 2 }));
    const { onChancho } = table(
      makeView({ seats, passing: false, race: { first: 2, at: 1000, deadline: 6000 } }),
    );
    expect(screen.getByTestId("race")).toBeTruthy();
    expect(screen.getByTestId("planted-2")).toBeTruthy();
    expect(screen.getByText("¡Caro puso la mano! Poné la tuya")).toBeTruthy();
    expect((screen.getByRole("button", { name: /1 de oros/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    await fireEvent.click(screen.getByTestId("chancho-button"));
    expect(onChancho).toHaveBeenCalledOnce();
  });

  it("lets nothing happen once this hand is down, or while a beat plays", async () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { planted: i === 0 }));
    const { onChancho } = table(
      makeView({ seats, passing: false, race: { first: 0, at: 1000, deadline: 6000 } }),
    );
    expect(screen.getByText("Tu mano está en la mesa")).toBeTruthy();
    await fireEvent.click(screen.getByTestId("chancho-button"));
    expect(onChancho).not.toHaveBeenCalled();
  });

  it("shows the hint in assisted mode, on its card or on the button", () => {
    table(makeView({ assisted: true, hint: { card: c(3, "espada"), chancho: false } }));
    expect(screen.getByTestId("hint").textContent).toContain("Pasá el 3 de espadas");
  });

  it("hints the hand down when there is four", () => {
    table(makeView({ assisted: true, hint: { card: null, chancho: true } }));
    expect(screen.getByTestId("hint").textContent).toContain("¡Poné la mano!");
  });

  it("shows each seat's letters", () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { letters: i }));
    table(makeView({ seats }));
    expect(screen.getByLabelText("3 letras")).toBeTruthy();
  });

  it("tells the move on screen in words", () => {
    table(makeView(), [ev("chancho", { seat: 1, number: 4 })]);
    expect(screen.getByText("¡Chancho! Beto juntó los cuatros")).toBeTruthy();
  });

  it("shows the round: the order, who was late, who missed", () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { letters: i === 3 ? 1 : 0 }));
    table(
      makeView({
        seats,
        can_deal: true,
        passing: false,
        last_round: {
          first: 1,
          number: 2,
          falsa: null,
          order: [
            { seat: 1, ms: 0 },
            { seat: 0, ms: 420 },
            { seat: 2, ms: 900 },
          ],
          letters: [3],
        },
      }),
    );
    const round = screen.getByTestId("round");
    expect(round.textContent).toContain("Beto juntó los cuatro doses");
    expect(round.textContent).toContain("+0.42 s");
    expect(round.textContent).toContain("no puso la mano");
  });

  it("shows a falsa", () => {
    table(
      makeView({
        can_deal: true,
        last_round: { first: null, number: null, falsa: 2, order: [], letters: [2] },
      }),
    );
    expect(screen.getByText("Caro puso la mano en falso")).toBeTruthy();
  });

  it("names the chancho at the end, and the way to another partida", () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { letters: i === 1 ? 7 : 2 }));
    table(
      makeView({
        seats,
        finished: true,
        chanchos: [1],
        passing: false,
        last_round: { first: 0, number: 1, falsa: null, order: [{ seat: 0, ms: 0 }], letters: [1] },
      }),
    );
    expect(screen.getByText("Beto: ¡chancho!")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/chancho",
    );
  });

  it("names the winner with eliminación", () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { letters: i === 0 ? 3 : 7, out: i !== 0 }));
    table(
      makeView({
        seats,
        eliminacion: true,
        finished: true,
        winner: 0,
        chanchos: [1, 2, 3],
        last_round: { first: 0, number: 1, falsa: null, order: [{ seat: 0, ms: 0 }], letters: [3] },
      }),
    );
    expect(screen.getByText("¡Ana gana la partida!")).toBeTruthy();
  });
});

describe("chancho va's words", () => {
  const view = makeView();

  it("names the numbers in Spanish", () => {
    expect(numberName(1)).toBe("unos");
    expect(numberName(6)).toBe("seises");
  });

  it("tells each event", () => {
    expect(eventText(ev("reparto", { seat: 3 }), view)).toBe("Reparte Dani");
    expect(eventText(ev("pase"), view)).toContain("Pasan las cartas");
    expect(eventText(ev("mano", { seat: 0, number: 350 }), view)).toBe(
      "Ana pone la mano (+350 ms)",
    );
    expect(eventText(ev("falsa", { seat: 1 }), view)).toBe("Beto puso la mano en falso");
    expect(eventText(ev("letra", { seat: 2, number: 3 }), view)).toBe("Caro se lleva la A");
    expect(eventText(ev("eliminado", { seat: 2 }), view)).toBe("Caro completó CHANCHO y sale");
    expect(eventText(ev("resultado", { seat: 1 }), view)).toBe("Beto es el chancho");
    expect(eventText(ev("resultado", { seat: 1 }), { ...view, eliminacion: true })).toBe(
      "¡Beto gana la partida!",
    );
    expect(eventText(ev("resultado"), view)).toBeNull();
    expect(eventText(ev("otro"), view)).toBeNull();
  });
});

describe("chancho va's beats", () => {
  const step = (kinds: string[]): ChanchoStepView =>
    ({ index: 1, seat: 0, view: makeView(), events: kinds.map((k) => ev(k)) }) as ChanchoStepView;

  it("keeps a hand going down short and the round's end longer", () => {
    expect(stepBeat(step(["reparto"])).ms).toBeGreaterThan(stepBeat(step(["pase"])).ms);
    expect(stepBeat(step(["mano"])).ms).toBeLessThan(stepBeat(step(["pase"])).ms);
    expect(stepBeat(step(["mano", "letra"])).ms).toBeGreaterThan(stepBeat(step(["pase"])).ms);
    expect(stepBeat(step(["reparto", "pase"])).kind).toBe("pase");
  });

  it("sees another hand down, not this seat's own", () => {
    const race = { first: 1, at: 0, deadline: 5000 };
    const down = (i: number) => [0, 1, 2, 3].map((s) => seat(s, { planted: s === i }));
    expect(otherHandDown(makeView({ race, seats: down(1) }))).toBe(true);
    expect(otherHandDown(makeView({ race, seats: down(0) }))).toBe(false);
    expect(otherHandDown(makeView())).toBe(false);
    expect(otherHandDown(null)).toBe(false);
  });
});
