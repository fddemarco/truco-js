import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import PigTable from "./PigTable.svelte";
import { otherHandDown, stepBeat } from "./session.svelte";
import { eventText, numberName } from "./text";
import type { PigEvent, PigStepView, PigView } from "./types";

const c = (number: number, suit: string) => ({ number, suit });
const ev = (kind: string, extra: Partial<PigEvent> = {}): PigEvent => ({
  seat: null,
  kind,
  card: null,
  cards: null,
  number: null,
  points: null,
  upheld: null,
  stakes: null,
  tallies: null,
  source: null,
  hand_kind: null,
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
    character: "rock" as const,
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

function makeView(extra: Partial<PigView> = {}): PigView {
  return {
    id: "c1",
    game: "pig",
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
    word: "PIGTAIL",
    elimination: false,
    numbers: [1, 2, 3, 4],
    hand_number: 1,
    dealer: 3,
    my_cards: [c(1, "coin"), c(1, "cup"), c(2, "club"), c(3, "sword")],
    my_choice: null,
    passing: true,
    passes: 0,
    race: null,
    last_round: null,
    assisted: false,
    hint: null,
    pigs: [],
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as PigView;
}

function table(view: PigView, events: PigEvent[] = [], busy = false) {
  const onPass = vi.fn();
  const onPig = vi.fn();
  render(PigTable, { props: { view, events, busy, onPass, onPig } });
  return { onPass, onPig };
}

describe("the pig table", () => {
  it("passes the card tapped, and asks for one first", async () => {
    const { onPass } = table(makeView());
    expect(screen.getByText("Elegí la carta que pasás a la izquierda")).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /2 de bastos/ }));
    expect(onPass).toHaveBeenCalledWith(c(2, "club"));
  });

  it("marks the chosen card and doesn't send it again", async () => {
    const { onPass } = table(makeView({ my_choice: c(3, "sword") }));
    const card = screen.getByRole("button", { name: /3 de espadas/ });
    expect(card.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Pasás el 3 de espadas: esperando a los demás")).toBeTruthy();
    await fireEvent.click(card);
    expect(onPass).not.toHaveBeenCalled();
  });

  it("picks a card with the number keys and puts the hand down with the space bar", async () => {
    const { onPass, onPig } = table(makeView());
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPass).toHaveBeenCalledWith(c(1, "cup"));
    await fireEvent.keyDown(window, { key: " ", code: "Space" });
    expect(onPig).toHaveBeenCalledOnce();
  });

  it("puts the hand down with the big button, even without four (a false is the player's risk)", async () => {
    const { onPig } = table(makeView());
    await fireEvent.click(screen.getByTestId("pig-button"));
    expect(onPig).toHaveBeenCalledOnce();
  });

  it("shows the race and asks to follow once another hand is down", async () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { planted: i === 2 }));
    const { onPig } = table(
      makeView({ seats, passing: false, race: { first: 2, at: 1000, deadline: 6000 } }),
    );
    expect(screen.getByTestId("race")).toBeTruthy();
    expect(screen.getByTestId("planted-2")).toBeTruthy();
    expect(screen.getByText("¡Caro puso la mano! Poné la tuya")).toBeTruthy();
    expect((screen.getByRole("button", { name: /1 de oros/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    await fireEvent.click(screen.getByTestId("pig-button"));
    expect(onPig).toHaveBeenCalledOnce();
  });

  it("lets nothing happen once this hand is down, or while a beat plays", async () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { planted: i === 0 }));
    const { onPig } = table(
      makeView({ seats, passing: false, race: { first: 0, at: 1000, deadline: 6000 } }),
    );
    expect(screen.getByText("Tu mano está en la mesa")).toBeTruthy();
    await fireEvent.click(screen.getByTestId("pig-button"));
    expect(onPig).not.toHaveBeenCalled();
  });

  it("shows the hint in assisted mode, on its card or on the button", () => {
    table(makeView({ assisted: true, hint: { card: c(3, "sword"), pig: false } }));
    expect(screen.getByTestId("hint").textContent).toContain("Pasá el 3 de espadas");
  });

  it("hints the hand down when there is four", () => {
    table(makeView({ assisted: true, hint: { card: null, pig: true } }));
    expect(screen.getByTestId("hint").textContent).toContain("¡Poné la mano!");
  });

  it("shows each seat's letters", () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { letters: i }));
    table(makeView({ seats }));
    expect(screen.getByLabelText("3 letras")).toBeTruthy();
  });

  it("tells the move on screen in words", () => {
    table(makeView(), [ev("pig", { seat: 1, number: 4 })]);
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
          false_call: null,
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

  it("shows a false", () => {
    table(
      makeView({
        can_deal: true,
        last_round: { first: null, number: null, false_call: 2, order: [], letters: [2] },
      }),
    );
    expect(screen.getByText("Caro puso la mano en falso")).toBeTruthy();
  });

  it("names the pig at the end, and the way to another match", () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { letters: i === 1 ? 7 : 2 }));
    table(
      makeView({
        seats,
        finished: true,
        pigs: [1],
        passing: false,
        last_round: {
          first: 0,
          number: 1,
          false_call: null,
          order: [{ seat: 0, ms: 0 }],
          letters: [1],
        },
      }),
    );
    expect(screen.getByText("Beto: ¡chancho!")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe("/pig");
  });

  it("names the winner with elimination", () => {
    const seats = [0, 1, 2, 3].map((i) => seat(i, { letters: i === 0 ? 3 : 7, out: i !== 0 }));
    table(
      makeView({
        seats,
        elimination: true,
        finished: true,
        winner: 0,
        pigs: [1, 2, 3],
        last_round: {
          first: 0,
          number: 1,
          false_call: null,
          order: [{ seat: 0, ms: 0 }],
          letters: [3],
        },
      }),
    );
    expect(screen.getByText("¡Ana gana la partida!")).toBeTruthy();
  });
});

describe("pig's words", () => {
  const view = makeView();

  it("names the numbers in Spanish", () => {
    expect(numberName(1)).toBe("unos");
    expect(numberName(6)).toBe("seises");
  });

  it("tells each event", () => {
    expect(eventText(ev("deal", { seat: 3 }), view)).toBe("Reparte Dani");
    expect(eventText(ev("pass"), view)).toContain("Pasan las cartas");
    expect(eventText(ev("hand", { seat: 0, number: 350 }), view)).toBe(
      "Ana pone la mano (+350 ms)",
    );
    expect(eventText(ev("false_call", { seat: 1 }), view)).toBe("Beto puso la mano en falso");
    expect(eventText(ev("letter", { seat: 2, number: 3 }), view)).toBe("Caro se lleva la A");
    expect(eventText(ev("eliminated", { seat: 2 }), view)).toBe("Caro completó CHANCHO y sale");
    expect(eventText(ev("result", { seat: 1 }), view)).toBe("Beto es el chancho");
    expect(eventText(ev("result", { seat: 1 }), { ...view, elimination: true })).toBe(
      "¡Beto gana la partida!",
    );
    expect(eventText(ev("result"), view)).toBeNull();
    expect(eventText(ev("otro"), view)).toBeNull();
  });
});

describe("pig's beats", () => {
  const step = (kinds: string[]): PigStepView =>
    ({ index: 1, seat: 0, view: makeView(), events: kinds.map((k) => ev(k)) }) as PigStepView;

  it("keeps a hand going down short and the round's end longer", () => {
    expect(stepBeat(step(["deal"])).ms).toBeGreaterThan(stepBeat(step(["pass"])).ms);
    expect(stepBeat(step(["hand"])).ms).toBeLessThan(stepBeat(step(["pass"])).ms);
    expect(stepBeat(step(["hand", "letter"])).ms).toBeGreaterThan(stepBeat(step(["pass"])).ms);
    expect(stepBeat(step(["deal", "pass"])).kind).toBe("pass");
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
