import { fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import { fit, fromSlider, ofPot, toSlider } from "./bets";
import { cards } from "./hands";
import PokerTable from "./PokerTable.svelte";
import { places } from "./seating";
import { QUICK, stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText, handName, outcome } from "./text";
import type { PokerEvent, PokerMove, PokerSeatView, PokerStepView, PokerView } from "./types";

const ev = (kind: string, extra: Partial<PokerEvent> = {}): PokerEvent =>
  ({ seat: null, kind, amount: 0, to: 0, all_in: false, street: null, ...extra }) as PokerEvent;

const NAMES = ["Ana", "Beto", "Caro", "Dani", "Eva", "Fede"];

function seat(i: number, extra: Partial<PokerSeatView> = {}): PokerSeatView {
  return {
    seat: i,
    name: NAMES[i],
    character: "roca",
    marker: null,
    kind: i === 0 ? "human" : "bot",
    joined: true,
    online: true,
    forfeit_at: null,
    chips: 1000,
    bet: 0,
    dealt: true,
    folded: false,
    all_in: false,
    did: null,
    cards: [],
    made: null,
    won: 0,
    place: null,
    ...extra,
  } as PokerSeatView;
}

/** Ana, with the button, faces Caro's blind before the flop. */
function makeView(extra: Partial<PokerView> = {}): PokerView {
  return {
    id: "p1",
    game: "poker",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [
      seat(0),
      seat(1, { chips: 990, bet: 10, did: "ciega" }),
      seat(2, { chips: 980, bet: 20, did: "ciega" }),
    ],
    score: [1000, 990, 980],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    lobby_until: null,
    ended: null,
    events: [ev("reparto", { seat: 0 })],
    me: 0,
    step: 5,
    stack: 1000,
    pace: 8,
    hand_number: 2,
    small: 10,
    big: 20,
    next_blinds: [15, 30],
    level_hands: 7,
    button: 0,
    small_seat: 1,
    big_seat: 2,
    street: "preflop",
    board: [],
    pot: 30,
    pots: [],
    hand_over: false,
    showdown: false,
    my_cards: cards("Ks Kh"),
    my_hand: { kind: "par", cards: cards("Ks Kh") },
    options: { call: 20, min_to: 40, max_to: 1000 },
    assisted: false,
    hint: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as PokerView;
}

const idle = { events: [] as PokerEvent[], busy: false, thinking: false, beatSeat: null };
function table(view: PokerView, beat: Partial<Record<keyof typeof idle, unknown>> = {}) {
  const onMove = vi.fn(async (_: PokerMove) => {});
  const made = render(PokerTable, { props: { ...idle, ...beat, view, onMove } as never });
  return { onMove, ...made };
}
const button = (id: string) => screen.getByTestId<HTMLButtonElement>(id);
const text = (id: string) => screen.getByTestId(id).textContent?.replace(/\s+/g, " ").trim();

describe("my turn", () => {
  it("says what it costs and calls it", async () => {
    const { onMove } = table(makeView());
    expect(text("prompt")).toBe("Te toca: 20 para seguir");
    expect(text("my-hand")).toBe("Par de K");
    expect(button("stay").textContent).toContain("Igualar 20");
    await fireEvent.click(button("stay"));
    expect(onMove).toHaveBeenCalledWith({ kind: "igualar" });
  });

  it("folds, only over a bet (H4.4)", async () => {
    const { onMove, unmount } = table(makeView());
    await fireEvent.click(button("fold"));
    expect(onMove).toHaveBeenCalledWith({ kind: "irse" });
    unmount();
    const flop = table(makeView({ options: { call: 0, min_to: 20, max_to: 980 } }));
    expect(button("fold").disabled).toBe(true);
    expect(button("stay").textContent).toContain("Pasar");
    await fireEvent.click(button("stay"));
    expect(flop.onMove).toHaveBeenCalledWith({ kind: "pasar" });
  });

  it("raises to a size of the pot", async () => {
    const { onMove } = table(makeView());
    expect(button("bet").textContent).toContain("Subir a 40");
    // The call goes in first: 20, then the 50 that are in the pot by then.
    await fireEvent.click(screen.getByRole("button", { name: "Pozo" }));
    expect(button("bet").textContent).toContain("Subir a 70");
    await fireEvent.click(screen.getByRole("button", { name: "Más" }));
    await fireEvent.click(button("bet"));
    expect(onMove).toHaveBeenCalledWith({ kind: "apostar", to: 90 });
  });

  it("says all-in when it is everything", async () => {
    const { onMove } = table(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "All-in" }));
    expect(button("bet").textContent).toContain("All-in 1.000");
    await fireEvent.click(button("bet"));
    expect(onMove).toHaveBeenCalledWith({ kind: "apostar", to: 1000 });
  });

  it("offers a call for less, and no raise with nobody to answer it (H5.5)", () => {
    const seats = [seat(0, { chips: 15 }), seat(1, { chips: 0, bet: 400, all_in: true })];
    table(makeView({ seats, options: { call: 15, min_to: null, max_to: null } }));
    expect(button("stay").textContent).toContain("All-in 15");
    expect(button("bet").disabled).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("slider").disabled).toBe(true);
  });

  it("has a key for each move", async () => {
    const { onMove } = table(makeView());
    await fireEvent.keyDown(window, { key: "ArrowRight" });
    await fireEvent.keyDown(window, { key: "r" });
    await waitFor(() => expect(onMove).toHaveBeenCalledWith({ kind: "apostar", to: 60 }));
    await fireEvent.keyDown(window, { key: "e" });
    await waitFor(() => expect(onMove).toHaveBeenCalledWith({ kind: "igualar" }));
    await fireEvent.keyDown(window, { key: "q" });
    await waitFor(() => expect(onMove).toHaveBeenCalledWith({ kind: "irse" }));
  });

  it("gives a hint where the options are on", () => {
    table(makeView({ assisted: true, hint: { kind: "apostar", to: 60, chance: 71 } }));
    expect(text("hint")).toBe("Pista: subí a 60 · ganás el 71 %");
    expect(button("bet").textContent).toContain("Subir a 60");
  });

  it("offers nothing on another's turn", async () => {
    const { onMove } = table(makeView({ to_act: 1, options: null }));
    expect(text("prompt")).toBe("Juega Beto");
    for (const id of ["fold", "stay", "bet"]) expect(button(id).disabled).toBe(true);
    await fireEvent.keyDown(window, { key: "e" });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe("the table", () => {
  it("shows the blinds, and the next ones on the level's last hand (H2.6)", () => {
    const { unmount } = table(makeView());
    expect(text("blinds")).toContain("Ciegas 10/20 · suben en 7 manos");
    unmount();
    table(makeView({ level_hands: 1 }));
    expect(text("blinds")).toContain("la próxima, 15/30");
  });

  it("keeps the rivals' cards face down until they show them", () => {
    table(makeView());
    expect(within(screen.getByTestId("cards-1")).getAllByAltText("Dorso")).toHaveLength(2);
    expect(within(screen.getByTestId("my-cards")).getByAltText("K de picas")).toBeTruthy();
  });

  it("tells the side pots apart (H6.1)", () => {
    const pots = [
      { amount: 300, seats: [0, 1, 2] },
      { amount: 800, seats: [1, 2] },
    ];
    table(makeView({ pots, pot: 1100, street: "turn" }));
    expect(text("side-pots")).toBe("Principal: 300 · Aparte: 800");
  });

  it("ends a showdown with who won, with what, and the losing cards dark", () => {
    const board = cards("Kd 7c 7s 2h 3d");
    const full = { kind: "full" as const, cards: cards("Ks Kh Kd 7c 7s") };
    const beto = seat(1, {
      cards: cards("As 7h"),
      made: { kind: "pierna", cards: cards("7c 7s 7h As Kd") },
    });
    table(
      makeView({
        to_act: null,
        options: null,
        board,
        hand_over: true,
        showdown: true,
        seats: [seat(0, { won: 1200, cards: cards("Ks Kh"), made: full }), beto],
        my_hand: full,
      }),
    );
    expect(text("outcome")).toBe("Ana gana 1.200 · Full: K con 7");
    expect(text("seat-1")).toContain("Pierna");
    const dark = (alt: string) =>
      screen.getAllByAltText(alt)[0].closest(".poker-card")!.classList.contains("brightness-50");
    expect(dark("K de diamantes")).toBe(false);
    expect(dark("2 de corazones")).toBe(true);
    expect(dark("A de picas")).toBe(true);
  });

  it("lets a player who is out watch, with their place", () => {
    const view = makeView({
      seats: [seat(0, { chips: 0, dealt: false, place: 3 }), seat(1), seat(2)],
      my_cards: [],
      my_hand: null,
      options: null,
      to_act: 1,
    });
    table(view);
    expect(text("prompt")).toBe("Quedaste 3.º: podés mirar cómo sigue");
    expect(screen.queryByTestId("end")).toBeNull();
  });

  it("closes the partida with everyone's place (H9)", () => {
    table(
      makeView({
        finished: true,
        winner: 1,
        to_act: null,
        options: null,
        seats: [
          seat(0, { chips: 0, place: 2 }),
          seat(1, { chips: 3000, place: 1 }),
          seat(2, { chips: 0, dealt: false, place: 3 }),
        ],
      }),
    );
    expect(screen.getByText("¡Partida para Beto!")).toBeTruthy();
    expect(text("place-1")).toContain("Beto");
    expect(text("place-2")).toContain("Ana");
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe("/poker");
  });

  it("shows everyone to a spectator, and no panel", () => {
    table(makeView({ me: null, my_cards: [], my_hand: null, options: null }));
    for (const i of [0, 1, 2]) expect(screen.getByTestId(`seat-${i}`)).toBeTruthy();
    expect(screen.queryByTestId("bet-panel")).toBeNull();
  });
});

describe("the size of a bet", () => {
  const options = { call: 0, min_to: 20, max_to: 990 };

  it("stays within the rules, in whole chips (H1.3, H5)", () => {
    expect(fit(3, options)).toBe(20);
    expect(fit(52, options)).toBe(50);
    expect(fit(5000, options)).toBe(990);
    expect(fit(988, { ...options, max_to: 989 })).toBe(989);
  });

  it("goes from the smallest to all-in along the slider", () => {
    expect(fromSlider(0, options)).toBe(20);
    expect(fromSlider(1, options)).toBe(990);
    expect(fromSlider(0.5, options)).toBeLessThan(300);
    for (const to of [20, 100, 500, 990]) {
      expect(fromSlider(toSlider(to, options), options)).toBe(to);
    }
    expect(toSlider(15, { call: 0, min_to: 15, max_to: 15 })).toBe(1);
  });

  it("is a share of the pot after the call", () => {
    expect(ofPot({ options, bet: 0, pot: 100 }, 0.5)).toBe(50);
    expect(ofPot({ options: { ...options, call: 40 }, bet: 20, pot: 100 }, 1)).toBe(200);
  });
});

describe("the seats", () => {
  it("has a place for every rival, and for all six with a spectator", () => {
    for (const tall of [true, false]) {
      for (let n = 1; n <= 6; n++) {
        const all = places(n, tall);
        expect(all).toHaveLength(n);
        expect(new Set(all.map((p) => `${p.x},${p.y}`)).size).toBe(n);
      }
    }
  });

  it("goes round clockwise from my left", () => {
    const [left, , top, , right] = places(5, false);
    expect(left.x).toBeLessThan(50);
    expect(top.x).toBe(50);
    expect(right.x).toBeGreaterThan(50);
  });
});

describe("poker's words and beats", () => {
  const view = makeView();

  it("tells each event", () => {
    const line = (kind: string, extra: Partial<PokerEvent> = {}) =>
      eventText(ev(kind, { seat: 1, ...extra }), view);
    expect(line("reparto")).toBe("Reparte Beto");
    expect(line("irse")).toBe("Beto no va");
    expect(line("pasar")).toBe("Beto pasa");
    expect(line("igualar", { amount: 20 })).toBe("Beto iguala 20");
    expect(line("apostar", { amount: 60, to: 60 })).toBe("Beto apuesta 60");
    expect(line("subir", { amount: 100, to: 120 })).toBe("Beto sube a 120");
    expect(line("subir", { amount: 1990, to: 2000, all_in: true })).toBe("Beto pone todo: 1.990");
    expect(line("calle", { seat: null, street: "flop" })).toBe("Flop");
    expect(line("afuera", { number: 3 })).toBe("Beto queda afuera, 3.º");
    expect(line("resultado")).toBe("¡Partida para Beto!");
    expect(line("ciega")).toBeNull();
    expect(line("mostrar")).toBeNull();
  });

  it("names a hand by its cards", () => {
    const name = (kind: string, codes: string) =>
      handName({ kind: kind as never, cards: cards(codes) });
    expect(name("carta_alta", "As Jh")).toBe("Carta alta: A");
    expect(name("doble_par", "Ks Kh 7d 7c As")).toBe("Doble par: K y 7");
    expect(name("escalera", "9s 8h 7d 6c 5s")).toBe("Escalera al 9");
    expect(name("color", "As 9s 7s 6s 5s")).toBe("Color");
  });

  it("splits a tie between its winners, and names no hand without a showdown", () => {
    const seats = [seat(0, { won: 50 }), seat(1, { won: 55 }), seat(2)];
    expect(outcome({ seats, hand_over: true, showdown: false })).toEqual([
      "Beto gana 55",
      "Ana gana 50",
    ]);
    expect(outcome({ seats, hand_over: false, showdown: false })).toEqual([]);
  });

  it("gives the others time to think, and hurries with no person in the hand", () => {
    const step = (who: number, kind: string, over = view) =>
      ({ index: 1, seat: who, view: over, events: [ev(kind)] }) as unknown as PokerStepView;
    expect(stepBeat(step(0, "igualar"), 0).think).toBe(0);
    expect(stepBeat(step(1, "igualar"), 0).think).toBeGreaterThan(0);
    expect(stepBeat(step(1, "igualar"), 0).ms).toBe(TIMES.igualar.ms);
    const gone = makeView({ seats: [seat(0, { folded: true }), seat(1), seat(2)] });
    expect(stepBeat(step(1, "igualar", gone), 0).ms).toBe(TIMES.igualar.ms * QUICK);
    expect(stepBeat(step(1, "reparto", gone), 0).ms).toBe(stepBeat(step(1, "reparto"), 0).ms);
  });
});
