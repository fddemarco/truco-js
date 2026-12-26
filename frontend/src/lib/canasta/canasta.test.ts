import { fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import CanastaTable from "./CanastaTable.svelte";
import { cards } from "./rules";
import { stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText, hintText, teamName } from "./text";
import type { CanastaEvent, CanastaMove, CanastaSideView, CanastaView, Lay } from "./types";

const ev = (kind: string, extra: Partial<CanastaEvent> = {}): CanastaEvent =>
  ({ seat: null, kind, ...extra }) as CanastaEvent;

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
    team: i % 2,
    cards: 11,
    ...extra,
  };
}

const meld = (number: number, codes: string) => {
  const all = cards(codes);
  const clean = !all.some((c) => c.number === 2 || c.suit === "joker");
  return { number, cards: all, canasta: all.length >= 7, clean };
};
const side = (extra: Partial<CanastaSideView> = {}): CanastaSideView =>
  ({ melds: [], red_threes: [], minimum: 50, opened: false, canastas: 0, ...extra }) as never;
const opened = (...melds: ReturnType<typeof meld>[]) =>
  side({ melds, opened: true, minimum: 0 } as never);

function makeView(extra: Partial<CanastaView> = {}): CanastaView {
  return {
    id: "k1",
    game: "canasta",
    version: 3,
    server_ms: 0,
    started: true,
    seats: NAMES.map((_, i) => seat(i)),
    score: [340, 95],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    lobby_until: null,
    ended: null,
    events: [],
    me: 0,
    step: 5,
    format: "parejas",
    target: 5000,
    teams: 2,
    canastas_to_cut: 1,
    hand_number: 2,
    starter: 1,
    phase: "jugar",
    mazo: 40,
    pozo: 6,
    pozo_top: cards("Kd")[0],
    frozen: false,
    sides: [side(), side()],
    my_cards: cards("5p 5c 5d 8t Kp Kc Ap Ad 2t *"),
    drawn: [],
    takes: [],
    way_out: null,
    can_ask: false,
    answer: null,
    assisted: false,
    hint: null,
    last_hand: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as CanastaView;
}

function table(view: CanastaView, events: CanastaEvent[] = [], extra = {}) {
  const on = {
    onDraw: vi.fn(),
    onTake: vi.fn(),
    onStop: vi.fn(),
    onLay: vi.fn(),
    onThrow: vi.fn(),
    onCut: vi.fn(),
    onAsk: vi.fn(),
    onAnswer: vi.fn(),
  };
  render(CanastaTable, {
    props: { view, events, busy: false, thinking: false, beatSeat: null, ...on, ...extra },
  });
  return on;
}

const pick = async (...names: string[]) => {
  for (const name of names) {
    const all = within(screen.getByTestId("my-hand")).getAllByRole("button", { name });
    await fireEvent.click(all.find((b) => b.getAttribute("aria-pressed") === "false")!);
  }
};
const button = (name: string | RegExp) =>
  within(screen.getByTestId("actions")).getByRole("button", { name }) as HTMLButtonElement;
const prompt = () => screen.getByTestId("prompt").textContent?.trim();

describe("drawing and taking the pozo", () => {
  it("draws from the mazo, and leaves alone a pozo that can't be taken", async () => {
    const on = table(makeView({ phase: "robar" }));
    expect((screen.getByTestId("pozo") as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.click(screen.getByTestId("mazo"));
    expect(on.onDraw).toHaveBeenCalledOnce();
  });

  it("takes the pozo at once when nothing leaves the hand", async () => {
    const take: Lay[] = [{ number: 13, cards: [] }];
    const on = table(
      makeView({
        phase: "robar",
        takes: [take] as never,
        sides: [opened(meld(13, "Kp Kc Kt")), side()],
      }),
    );
    await fireEvent.click(screen.getByTestId("pozo"));
    expect(on.onTake).toHaveBeenCalledWith(take);
  });

  it("asks how when cards go down with it", async () => {
    const two: Lay[] = [{ number: 13, cards: cards("Kp Kc") }];
    const wild: Lay[] = [{ number: 13, cards: cards("Kp 2t") }];
    const on = table(makeView({ phase: "robar", takes: [two, wild] as never }));
    await fireEvent.click(screen.getByTestId("pozo"));
    expect(on.onTake).not.toHaveBeenCalled();
    const ways = within(screen.getByTestId("takes"));
    await fireEvent.click(ways.getByRole("button", { name: /Bajás K 2 con K/ }));
    expect(on.onTake).toHaveBeenCalledWith(wild);
    await fireEvent.click(screen.getByTestId("pozo"));
    await fireEvent.click(screen.getByRole("button", { name: "Dejar" }));
    expect(screen.queryByTestId("takes")).toBeNull();
  });

  it("opens with the pozo and the juegos set aside", async () => {
    const my_cards = cards("8p 8c 8d Jt Kp Kc Ap");
    const on = table(makeView({ phase: "robar", my_cards, takes: [] }));
    expect((screen.getByTestId("pozo") as HTMLButtonElement).disabled).toBe(true);
    await pick("8 de picas", "8 de corazones", "8 de diamantes");
    await fireEvent.click(button(/Apartar/)); // 30, and three kings make 60
    await fireEvent.click(screen.getByTestId("pozo"));
    await fireEvent.click(within(screen.getByTestId("takes")).getAllByRole("button")[0]);
    expect(on.onTake).toHaveBeenCalledWith([
      { number: 13, cards: cards("Kp Kc") },
      { number: 8, cards: cards("8p 8c 8d") },
    ]);
  });

  it("can't open before taking a card", async () => {
    table(makeView({ phase: "robar" }));
    await pick("A de picas", "A de diamantes", "2 de tréboles");
    expect(button(/Abrir/).disabled).toBe(true);
  });

  it("ends the mano when the mazo is out", async () => {
    const on = table(makeView({ phase: "robar", mazo: 0 }));
    expect((screen.getByTestId("mazo") as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.click(button("Terminar mano"));
    expect(on.onStop).toHaveBeenCalledOnce();
  });
});

describe("laying down", () => {
  it("sets juegos aside until they are worth the opening", async () => {
    const on = table(makeView());
    await pick("5 de picas", "5 de corazones", "5 de diamantes");
    expect(screen.getByTestId("opening").textContent).toBe("15/50");
    await fireEvent.click(button(/Apartar/));
    expect(on.onLay).not.toHaveBeenCalled();
    const ours = within(screen.getByTestId("ours"));
    expect(ours.getByRole("button", { name: "Juego de 5: 3 cartas" })).toBeTruthy();
    expect(within(screen.getByTestId("my-hand")).getAllByRole("button")).toHaveLength(7);
    await pick("K de picas", "K de corazones", "2 de tréboles");
    await fireEvent.click(button(/Abrir/));
    expect(on.onLay).toHaveBeenCalledWith([
      { number: 5, cards: cards("5p 5c 5d") },
      { number: 13, cards: cards("Kp Kc 2t") },
    ]);
  });

  it("takes a juego set aside back to the hand", async () => {
    table(makeView());
    await pick("5 de picas", "5 de corazones", "5 de diamantes");
    await fireEvent.click(button(/Apartar/));
    await fireEvent.click(screen.getByTestId("meld-5"));
    expect(screen.queryByTestId("meld-5")).toBeNull();
    expect(within(screen.getByTestId("my-hand")).getAllByRole("button")).toHaveLength(10);
  });

  it("lays several juegos at once, the comodín on the one that needs it", async () => {
    const on = table(makeView({ sides: [opened(meld(8, "8p 8c 8d")), side()] }));
    await pick("8 de tréboles", "K de picas", "K de corazones", "joker");
    await fireEvent.click(button("Bajar"));
    expect(on.onLay).toHaveBeenCalledWith([
      { number: 8, cards: cards("8t") },
      { number: 13, cards: cards("Kp Kc *") },
    ]);
  });

  it("puts a comodín alone on the juego tapped", async () => {
    const on = table(
      makeView({ sides: [opened(meld(8, "8p 8c 8d"), meld(9, "9p 9c 2c 2d *")), side()] }),
    );
    await pick("joker");
    expect(prompt()).toBe("Tocá el juego donde va el comodín");
    expect((screen.getByTestId("meld-9") as HTMLButtonElement).disabled).toBe(true); // has three
    await fireEvent.click(screen.getByTestId("meld-8"));
    expect(on.onLay).toHaveBeenCalledWith([{ number: 8, cards: cards("*") }]);
  });

  it("says why a selection can't go down", async () => {
    table(makeView({ sides: [opened(meld(8, "8p 8c 8d")), side()] }));
    await pick("K de picas", "K de corazones");
    expect(prompt()).toBe("Un juego lleva tres cartas o más");
    expect(button("Bajar").disabled).toBe(true);
    await pick("A de picas", "A de diamantes", "joker");
    expect(prompt()).toBe("Bajá los juegos de a uno para elegir dónde va el comodín");
  });

  it("keeps two cards in the hand", async () => {
    const mine = { sides: [opened(meld(8, "8p 8c 8d")), side()], my_cards: cards("Kp Kc Kd 5p") };
    const on = table(makeView(mine));
    await pick("K de picas", "K de corazones", "K de diamantes");
    expect(button("Bajar").disabled).toBe(true);
    expect(prompt()).toContain("Te tienen que quedar dos cartas");
    expect(on.onLay).not.toHaveBeenCalled();
  });

  it("tells two equal cards apart", async () => {
    const on = table(
      makeView({
        my_cards: cards("9p 9p 9c 4t 4t"),
        sides: [opened(meld(8, "8p 8c 8d")), side()],
      }),
    );
    await pick("9 de picas", "9 de picas", "9 de corazones");
    await fireEvent.click(button("Bajar"));
    expect(on.onLay).toHaveBeenCalledWith([{ number: 9, cards: cards("9p 9p 9c") }]);
  });
});

describe("ending the turn", () => {
  it("throws the one card picked, by the button or on the pozo", async () => {
    const on = table(makeView());
    expect(button("Tirar").disabled).toBe(true);
    await pick("8 de tréboles");
    await fireEvent.click(button("Tirar"));
    expect(on.onThrow).toHaveBeenCalledWith(cards("8t")[0]);
    await fireEvent.click(screen.getByTestId("pozo"));
    expect(on.onThrow).toHaveBeenCalledTimes(2);
  });

  it("cuts when it can, and asks the partner first only in parejas", async () => {
    const out = { way_out: { lays: [], discard: null }, can_ask: true };
    const on = table(makeView(out));
    await fireEvent.click(button("Cortar"));
    await fireEvent.click(button("¿Puedo cortar?"));
    expect(on.onCut).toHaveBeenCalledOnce();
    expect(on.onAsk).toHaveBeenCalledOnce();
    document.body.innerHTML = "";
    table(makeView({ format: "mano_a_mano", seats: [seat(0), seat(1)] }));
    expect(within(screen.getByTestId("actions")).queryByText("¿Puedo cortar?")).toBeNull();
    expect(button("Cortar").disabled).toBe(true);
  });

  it("answers the partner", async () => {
    const on = table(makeView({ phase: "responder" }));
    const ask = within(screen.getByTestId("answer"));
    expect(ask.getByText("Caro pregunta: ¿puedo cortar?")).toBeTruthy();
    await fireEvent.click(ask.getByRole("button", { name: "No" }));
    expect(on.onAnswer).toHaveBeenCalledWith(false);
  });

  it("sends one move at a time", async () => {
    let done = () => {};
    const onThrow = vi.fn(() => new Promise<void>((r) => (done = r)));
    table(makeView(), [], { onThrow });
    await pick("8 de tréboles");
    await fireEvent.click(button("Tirar"));
    await fireEvent.click(button("Tirar"));
    expect(onThrow).toHaveBeenCalledOnce();
    done();
    await waitFor(() => expect(button("Tirar").disabled).toBe(false));
  });

  it("lets cards be picked out of turn, and nothing sent", async () => {
    table(makeView({ to_act: 1 }));
    expect(prompt()).toBe("Juega Beto");
    await pick("8 de tréboles");
    expect(button("Tirar").disabled).toBe(true);
  });

  it("doesn't take the other copy of a card for the one thrown", async () => {
    const view = makeView({ my_cards: cards("8t 9p 9p Kd") });
    const { rerender } = render(CanastaTable, {
      props: { view, events: [], busy: false, thinking: false, beatSeat: null } as never,
    });
    const picked = () =>
      within(screen.getByTestId("my-hand"))
        .getAllByRole("button")
        .filter((b) => b.getAttribute("aria-pressed") === "true").length;
    await pick("9 de picas", "K de diamantes");
    expect(picked()).toBe(2);
    await rerender({ view: { ...view, my_cards: cards("8t 9p Kd") } } as never);
    await waitFor(() => expect(picked()).toBe(1)); // the K stays picked
  });

  it("keeps a juego set aside when another copy of its card leaves", async () => {
    const view = makeView({ my_cards: cards("5p 5p 5c 5d 8t") });
    const { rerender } = render(CanastaTable, {
      props: { view, events: [], busy: false, thinking: false, beatSeat: null } as never,
    });
    const fives = within(screen.getByTestId("my-hand")).getAllByRole("button");
    for (const i of [1, 2, 3]) await fireEvent.click(fives[i]);
    await fireEvent.click(button(/Apartar/));
    await rerender({ view: { ...view, my_cards: cards("5p 5c 5d 8t") } } as never);
    expect(screen.getByRole("button", { name: "Juego de 5: 3 cartas" })).toBeTruthy();
    expect(within(screen.getByTestId("my-hand")).getAllByRole("button")).toHaveLength(1);
  });

  it("forgets what was picked at the next mano", async () => {
    const view = makeView();
    const { rerender } = render(CanastaTable, {
      props: { view, events: [], busy: false, thinking: false, beatSeat: null } as never,
    });
    await pick("8 de tréboles");
    await rerender({ view: { ...view, hand_number: 3 } } as never);
    await waitFor(() =>
      expect(
        within(screen.getByTestId("my-hand"))
          .getByRole("button", { name: "8 de tréboles" })
          .getAttribute("aria-pressed"),
      ).toBe("false"),
    );
  });
});

describe("what the table tells", () => {
  it("shows both sides, a frozen pozo and the canastas", () => {
    const rivals = opened(meld(8, "8p 8c 8d 8t 8p 8c 8d"), meld(9, "9p 9c 9d 9t 9p 2c *"));
    table(
      makeView({ frozen: true, sides: [side({ red_threes: cards("3c 3d") as never }), rivals] }),
    );
    const theirs = within(screen.getByTestId("rivals"));
    expect(theirs.getByRole("button", { name: "Canasta limpia de 8: 7 cartas" })).toBeTruthy();
    expect(theirs.getByRole("button", { name: "Canasta sucia de 9: 7 cartas" })).toBeTruthy();
    const ours = within(screen.getByTestId("ours"));
    expect(ours.getByText("abre con 50")).toBeTruthy();
    expect(ours.getByRole("img", { name: "2 treses rojos" })).toBeTruthy();
    expect(screen.getByTestId("pozo").querySelector("[data-off]")).toBeTruthy(); // only the hint
    expect(screen.getByText(/Congelado/).closest("[data-off]")).toBeNull();
  });

  it("marks the partner, and shows two rivals when everyone plays alone", () => {
    table(makeView());
    expect(screen.getByTestId("seat-2").textContent).toContain("compañero");
    expect(screen.getByTestId("score").textContent).toContain("Nosotros");
    document.body.innerHTML = "";
    const seats = [0, 1, 2].map((i) => seat(i, { team: i }));
    table(
      makeView({
        format: "tres",
        seats,
        teams: 3,
        score: [0, 0, 0],
        sides: [side(), side(), side()],
      }),
    );
    const theirs = within(screen.getByTestId("rivals"));
    expect(theirs.getByText("Beto")).toBeTruthy();
    expect(theirs.getByText("Caro")).toBeTruthy();
  });

  it("marks the hint on the cards and says it", () => {
    const hint = { kind: "tirar", lays: [], card: cards("8t")[0], yes: false } as CanastaMove;
    table(makeView({ assisted: true, hint }));
    expect(screen.getByTestId("hint").textContent).toContain("Pista: tirá 8 de tréboles");
    const card = within(screen.getByTestId("my-hand")).getByRole("button", {
      name: "8 de tréboles",
    });
    expect(within(card).getByTestId("hint-mark")).toBeTruthy();
    expect(screen.getAllByTestId("hint-mark")).toHaveLength(2); // the card and the button
  });

  it("says a question over the player", () => {
    table(makeView(), [ev("preguntar", { seat: 2 })], { busy: true });
    expect(screen.getByTestId("said-2").textContent).toBe("¿Puedo cortar?");
  });

  const count = (points: number, extra = {}) => ({
    cards: 0,
    canastas: 0,
    red_threes: 0,
    cut: 0,
    left: 0,
    points,
    ...extra,
  });
  const over = {
    phase: "terminada" as const,
    to_act: null,
    last_hand: {
      cutter: 2,
      hidden: false,
      counts: [
        count(580, { cards: 180, canastas: 300, cut: 100 }),
        count(-215, { red_threes: -100, left: 115 }),
      ],
      left: [[], cards("Kp Kc"), [], cards("*")],
    },
  };

  it("counts the mano", () => {
    table(makeView(over));
    const panel = screen.getByTestId("hand-result");
    expect(panel.textContent).toContain("Cortó Caro");
    expect(screen.getByTestId("points-0").textContent).toBe("+580");
    expect(screen.getByTestId("points-1").textContent).toBe("−215");
    expect(within(panel).getByText("−115")).toBeTruthy(); // the cards in hand are taken away
    expect(within(screen.getByTestId("left-1")).getAllByRole("img")).toHaveLength(2);
    expect(screen.queryByTestId("left-2")).toBeNull();
  });

  it("tells who won and where to go", () => {
    table(makeView({ ...over, finished: true, winner: 0, score: [5120, 900] }));
    expect(screen.getByText("¡Partida para Ana y Caro!")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/canasta",
    );
  });
});

describe("canasta's words and beats", () => {
  const view = makeView();

  it("tells each event", () => {
    const text = (kind: string, extra: Partial<CanastaEvent> = {}) =>
      eventText(ev(kind, { seat: 1, ...extra }), view);
    expect(text("reparto")).toBe("Se reparte: empieza Beto");
    expect(text("tres_rojo")).toBe("Beto baja un tres rojo");
    expect(text("robar")).toBe("Beto roba del mazo");
    expect(text("levantar", { number: 7 })).toBe("Beto levanta el pozo: 7 cartas");
    expect(text("bajar", { cards: cards("Kp Kc *") as never })).toBe("Beto baja K K joker");
    expect(text("canasta", { number: 13, clean: true })).toBe("¡Canasta limpia de K de Beto!");
    expect(text("canasta", { number: 9, clean: false })).toBe("Canasta sucia de 9 de Beto");
    expect(text("tirar", { card: cards("3p")[0] as never })).toBe("Beto tira 3 de picas");
    expect(text("preguntar")).toBe("Beto: ¿puedo cortar?");
    expect(text("responder", { yes: true })).toBe("Beto dice que sí");
    expect(text("responder", { yes: false })).toBe("Beto dice que no");
    expect(text("cortar")).toBe("Beto corta");
    expect(text("cortar", { hidden: true })).toBe("¡Beto corta en oculta!");
    expect(text("sin_mazo", { seat: null })).toBe("No queda mazo: termina la mano");
    expect(text("resultado", { team: 1 })).toBe("¡Partida para Beto y Dani!");
    expect(text("fin_mano")).toBeNull();
    expect(teamName({ seats: [seat(0), seat(1)] } as never, 0)).toBe("Ana");
  });

  it("puts every hint into words", () => {
    const hint = (kind: string, extra = {}) =>
      hintText({ kind, lays: [], card: null, yes: false, ...extra } as CanastaMove);
    const lays = [
      { number: 13, cards: cards("Kp Kc") },
      { number: 5, cards: cards("5p 5c *") },
    ];
    expect(hint("robar")).toBe("Pista: robá del mazo");
    expect(hint("levantar", { lays: [{ number: 13, cards: [] }] })).toBe("Pista: levantá el pozo");
    expect(hint("levantar", { lays })).toBe("Pista: levantá el pozo con K K + 5 5 joker");
    expect(hint("terminar")).toBe("Pista: terminá la mano");
    expect(hint("bajar", { lays })).toBe("Pista: bajá K K + 5 5 joker");
    expect(hint("cortar")).toBe("Pista: cortá");
    expect(hint("preguntar")).toBe("Pista: preguntá si podés cortar");
    expect(hint("responder", { yes: true })).toBe("Pista: decí que sí");
    expect(hint("responder")).toBe("Pista: decí que no");
  });

  it("lets the others think before they take cards, and holds the cut", () => {
    const step = (seat: number | null, ...kinds: string[]) => ({
      index: 1,
      seat,
      events: kinds.map((k) => ev(k, { seat })),
      view,
    });
    expect(stepBeat(step(1, "robar"), 0)).toMatchObject({
      kind: "robar",
      think: TIMES.think.ms,
      ms: 650,
    });
    expect(stepBeat(step(0, "robar"), 0)).toMatchObject({ think: 0, ms: 650 - TIMES.think.ms });
    expect(stepBeat(step(1, "bajar", "canasta"), 0)).toMatchObject({ kind: "canasta", ms: 1300 });
    expect(stepBeat(step(1, "tirar", "cortar", "fin_mano"), 0)).toMatchObject({ ms: TIMES.end.ms });
    expect(stepBeat(step(null, "reparto"), 0)).toMatchObject({ kind: "reparto", seat: null });
  });
});
