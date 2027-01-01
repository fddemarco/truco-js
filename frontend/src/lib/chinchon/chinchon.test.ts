import { DEFAULT_TIMING, paceOf } from "$lib/animation";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import { isLocalRequest } from "$lib/local/server";
import ChinchonTable from "./ChinchonTable.svelte";
import { stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText } from "./text";
import {
  byNumber,
  bySuit,
  type ChinchonEvent,
  type ChinchonMove,
  type ChinchonView,
} from "./types";

const c = (number: number, suit: string) => ({ number, suit, effect: null, shown_as: null });
const ev = (kind: string, extra: Partial<ChinchonEvent> = {}): ChinchonEvent =>
  ({
    seat: null,
    kind,
    card: null,
    source: null,
    number: null,
    points: null,
    ...extra,
  }) as ChinchonEvent;

function seat(i: number, name: string, extra = {}) {
  return {
    seat: i,
    name,
    character: "roca" as const,
    marker: null,
    kind: i === 0 ? ("human" as const) : ("bot" as const),
    joined: true,
    online: true,
    forfeit_at: null,
    cards: 7,
    score: 10 * i,
    out: false,
    rejoined: false,
    ...extra,
  };
}

const HAND = [
  c(1, "oro"),
  c(2, "oro"),
  c(3, "oro"),
  c(5, "espada"),
  c(5, "basto"),
  c(5, "copa"),
  c(12, "espada"),
];
const move = (kind: string, card: ReturnType<typeof c> | null, extra = {}): ChinchonMove =>
  ({ kind, source: null, card, points: null, chinchon: false, ...extra }) as ChinchonMove;

function makeView(extra: Partial<ChinchonView> = {}): ChinchonView {
  return {
    id: "c1",
    game: "chinchon",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [seat(0, "Ana"), seat(1, "Beto")],
    score: [0, 10],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [],
    me: 0,
    step: 5,
    deck: 50,
    limit: 100,
    menos_diez: true,
    reenganche: false,
    hand_number: 1,
    dealer: 1,
    phase: "robar",
    stock: 30,
    pozo: c(7, "copa"),
    pozo_size: 3,
    rebuilt: false,
    my_cards: HAND,
    arrangement: {
      melds: [HAND.slice(0, 3), HAND.slice(3, 6)],
      loose: [c(12, "espada")],
      points: 12,
    },
    drawn: null,
    moves: [move("robar", null, { source: "mazo" }), move("robar", null, { source: "pozo" })],
    last_hand: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as ChinchonView;
}

/** The view after drawing the 4 de oros from the mazo: throw any card, or cut. */
function throwing(): ChinchonView {
  const hand = [...HAND, c(4, "oro")];
  return makeView({
    phase: "tirar",
    my_cards: hand,
    drawn: c(4, "oro"),
    arrangement: {
      melds: [hand.slice(0, 3).concat([c(4, "oro")]), HAND.slice(3, 6)],
      loose: [c(12, "espada")],
      points: 12,
    },
    moves: [...hand.map((x) => move("tirar", x)), move("cortar", c(12, "espada"), { points: 0 })],
  });
}

function table(view: ChinchonView, events: ChinchonEvent[] = []) {
  const handlers = { onDraw: vi.fn(), onThrow: vi.fn(), onCut: vi.fn() };
  render(ChinchonTable, {
    props: { view, events, busy: false, thinking: false, beatSeat: null, ...handlers },
  });
  return handlers;
}

describe("the chinchón table", () => {
  it("draws from the mazo or the pozo on your turn", async () => {
    const { onDraw } = table(makeView());
    expect(screen.getByText(/Levantá del mazo o del pozo/)).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Pozo: 7 de copas" }));
    expect(onDraw).toHaveBeenCalledWith("pozo");
    await fireEvent.click(screen.getByRole("button", { name: "Mazo" }));
    expect(onDraw).toHaveBeenCalledWith("mazo");
  });

  it("groups the hand in juegos and counts the loose cards", () => {
    table(makeView());
    expect(screen.getByText(/Sueltas: 12/)).toBeTruthy();
    const hand = screen.getByTestId("my-hand");
    expect(hand.children).toHaveLength(3); // two juegos and the loose card
  });

  it("throws a picked card, by its button or a second tap", async () => {
    const { onThrow } = table(throwing());
    const card = screen.getByRole("button", { name: "2 de oros" });
    await fireEvent.click(card);
    await fireEvent.click(screen.getByRole("button", { name: "Tirar" }));
    expect(onThrow).toHaveBeenCalledWith(c(2, "oro"));
    await fireEvent.click(screen.getByRole("button", { name: "5 de bastos" }));
    await fireEvent.click(screen.getByRole("button", { name: "5 de bastos" }));
    expect(onThrow).toHaveBeenLastCalledWith(c(5, "basto"));
  });

  it("cuts with a card that leaves 5 or fewer points, saying what it is worth", async () => {
    const { onCut, onThrow } = table(throwing());
    const cut = screen.getByRole("button", { name: "Cortar" }) as HTMLButtonElement;
    expect(cut.disabled).toBe(true); // nothing picked: greyed out, in its place
    const rey = screen.getByRole("button", { name: "12 de espadas" });
    await fireEvent.click(rey);
    await fireEvent.click(rey); // it can cut: a second tap doesn't throw it
    expect(onThrow).not.toHaveBeenCalled();
    await fireEvent.click(screen.getByRole("button", { name: "Cortar: menos diez" }));
    expect(onCut).toHaveBeenCalledWith(c(12, "espada"));
  });

  it("hints where to draw from in assisted mode", () => {
    table(makeView({ assisted: true, hint: move("robar", null, { source: "pozo" }) }));
    expect(screen.getByTestId("hint").textContent).toContain("Pista: robá del pozo.");
    expect(screen.getByRole("button", { name: "Pozo: 7 de copas" }).dataset.hint).toBe("true");
    expect(screen.getByRole("button", { name: "Mazo" }).dataset.hint).toBeUndefined();
  });

  it("hints the card to throw or to cut with", () => {
    const view = throwing();
    table({ ...view, assisted: true, hint: move("cortar", c(12, "espada"), { points: 0 }) });
    expect(screen.getByTestId("hint").textContent).toContain("Pista: cortá con el 12 de espadas.");
    expect(screen.getAllByTestId("hint-card")).toHaveLength(1);
  });

  it("words a hint to throw", () => {
    table({ ...throwing(), assisted: true, hint: move("tirar", c(4, "oro")) });
    expect(screen.getByTestId("hint").textContent).toContain("Pista: tirá el 4 de oros.");
  });

  it("lets nothing be played out of turn", async () => {
    const { onDraw } = table(makeView({ to_act: 1, moves: [] }));
    expect(screen.getByText("Juega Beto")).toBeTruthy();
    const pozo = screen.getByRole("button", { name: /Pozo/ }) as HTMLButtonElement;
    expect(pozo.disabled).toBe(true);
    expect(onDraw).not.toHaveBeenCalled();
  });

  it("sorts the hand by suit or by number", async () => {
    table(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "Número" }));
    const names = [...screen.getByTestId("my-hand").querySelectorAll("button")].map((b) =>
      b.getAttribute("aria-label"),
    );
    expect(names[0]).toBe("1 de oros");
    expect(names.at(-1)).toBe("12 de espadas");
  });

  it("shows everyone's juegos after a cut, and the winner at the end", () => {
    table(
      makeView({
        phase: "terminada",
        to_act: null,
        finished: true,
        winner: 0,
        my_cards: [],
        moves: [],
        arrangement: null,
        last_hand: {
          cutter: 0,
          chinchon: false,
          seats: [
            {
              seat: 0,
              melds: [HAND.slice(0, 3), HAND.slice(3, 6)],
              laid_off: [],
              loose: [],
              points: -10,
            },
            { seat: 1, melds: [], laid_off: [c(4, "oro")], loose: [c(12, "copa")], points: 12 },
          ],
        },
      }),
    );
    expect(screen.getByText("¡Partida para Ana!")).toBeTruthy();
    expect(screen.getByText("Cortó Ana")).toBeTruthy();
    expect(screen.getByText("-10")).toBeTruthy();
    expect(screen.getByText("+12")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/chinchon",
    );
  });
});

describe("chinchón's Modo Fiesta", () => {
  it("shows the deck and when the next modifier turns up", async () => {
    table(
      makeView({
        party: {
          intensity: "caos",
          slots: 4,
          revealed: [{ id: "segunda_vida", side: 1, at: 2 }],
          progress: 3,
          next_at: 4,
          stage: null,
          stage_hands: null,
          permanents: [{ id: "segunda_vida", side: 1, at: 0 }],
        },
      }),
    );
    await fireEvent.click(screen.getByRole("button", { name: "Modo Fiesta" }));
    const panel = screen.getByTestId("party-panel");
    expect(panel.textContent).toContain("Segunda vida · Beto");
    expect(panel.textContent).toContain("antes de la mano 5");
  });

  it("tells a reveal and a segunda vida in words", () => {
    const view = makeView();
    expect(eventText(ev("modificador", { power: "borron", seat: 0 }), view)).toBe(
      "Modificador: Borrón para Ana",
    );
    expect(eventText(ev("modificador", { power: "pozo_cerrado" }), view)).toBe(
      "Modificador: Pozo cerrado",
    );
    expect(eventText(ev("reenganche", { seat: 1, power: "segunda_vida", number: 80 }), view)).toBe(
      "Segunda vida: Beto vuelve con 80",
    );
  });
});

describe("chinchón's words and beats", () => {
  it("tells each move, hiding a draw from the mazo", () => {
    const view = makeView();
    expect(eventText(ev("robar", { seat: 1, source: "mazo" }), view)).toBe("Beto levanta del mazo");
    expect(eventText(ev("robar", { seat: 1, source: "pozo", card: c(7, "copa") }), view)).toBe(
      "Beto levanta el 7 de copas del pozo",
    );
    expect(eventText(ev("tirar", { seat: 0, card: c(2, "comodin") }), view)).toBe(
      "Ana tira el comodín",
    );
    expect(eventText(ev("chinchon", { seat: 0 }), view)).toBe("¡Chinchón de Ana!");
    expect(eventText(ev("fin_mano"), view)).toBe("Se acabó el mazo otra vez: fin de la mano");
    expect(eventText(ev("reenganche", { seat: 1, number: 87 }), view)).toBe(
      "Beto se reengancha con 87",
    );
  });

  it("gives others a moment to think before they draw, and a chinchón more time", () => {
    const view = makeView();
    const mine = stepBeat({ index: 1, seat: 0, events: [ev("robar")], view }, 0);
    const theirs = stepBeat({ index: 2, seat: 1, events: [ev("robar")], view }, 0);
    const cut = stepBeat({ index: 3, seat: 1, events: [ev("cortar"), ev("chinchon")], view }, 0);
    expect(mine.think).toBe(0);
    expect(theirs.think).toBe(TIMES.think.ms * paceOf(DEFAULT_TIMING));
    expect(cut.think).toBe(0);
    expect(cut.ms).toBeGreaterThan(theirs.ms);
  });

  it("sorts cards by suit and by number, comodines last", () => {
    const cards = [c(1, "comodin"), c(7, "basto"), c(3, "oro"), c(3, "copa")];
    expect(bySuit(cards).map((x) => `${x.number}${x.suit}`)).toEqual([
      "3oro",
      "3copa",
      "7basto",
      "1comodin",
    ]);
    expect(byNumber(cards).at(-1)?.suit).toBe("comodin");
  });

  it("answers an offline chinchón game's moves in this browser", () => {
    expect(isLocalRequest(new Request("http://x/api/chinchon/local.ab/play"))).toBe(true);
    expect(isLocalRequest(new Request("http://x/api/chinchon/ab12/play"))).toBe(false);
  });
});
