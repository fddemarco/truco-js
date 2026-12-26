import { fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import BurakoTable from "./BurakoTable.svelte";
import { arrange, tiles } from "./rules";
import { stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText, hintText, teamName } from "./text";
import type { BurakoEvent, BurakoMove, BurakoSideView, BurakoView } from "./types";

const ev = (kind: string, extra: Partial<BurakoEvent> = {}): BurakoEvent =>
  ({ seat: null, kind, ...extra }) as BurakoEvent;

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
    tiles: 11,
    ...extra,
  };
}

const meld = (codes: string) => {
  const juego = arrange(tiles(codes))!;
  const canasta = juego.tiles.length >= 7;
  return { ...juego, canasta, pure: canasta && juego.wild === null };
};
const side = (codes: string[] = [], extra: Partial<BurakoSideView> = {}): BurakoSideView => {
  const melds = codes.map(meld);
  const canastas = melds.filter((m) => m.canasta).length;
  return { melds, canastas, muerto: false, ...extra } as BurakoSideView;
};

function makeView(extra: Partial<BurakoView> = {}): BurakoView {
  return {
    id: "k1",
    game: "burako",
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
    target: 3000,
    hand_number: 2,
    starter: 1,
    phase: "jugar",
    mazo: 30,
    pozo: tiles("9m 13a"),
    sides: [side(["5n 6n 7n", "8r 8a 8m"]), side()],
    my_tiles: tiles("8n 9n 4a 4r 4m 12r 1m *"),
    drawn: [],
    can_swap: false,
    barred: null,
    assisted: false,
    hint: null,
    last_hand: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as BurakoView;
}

function table(view: BurakoView, events: BurakoEvent[] = [], extra = {}) {
  const on = {
    onDraw: vi.fn(),
    onTake: vi.fn(),
    onSwap: vi.fn(),
    onLay: vi.fn(),
    onThrow: vi.fn(),
  };
  render(BurakoTable, {
    props: { view, events, busy: false, thinking: false, beatSeat: null, ...on, ...extra },
  });
  return on;
}

const hand = () => within(screen.getByTestId("my-hand"));
const pick = async (...names: string[]) => {
  for (const name of names) {
    const all = hand().getAllByRole("button", { name });
    await fireEvent.click(all.find((b) => b.getAttribute("aria-pressed") === "false")!);
  }
};
const picked = () =>
  hand()
    .getAllByRole("button")
    .filter((b) => b.getAttribute("aria-pressed") === "true")
    .map((b) => b.getAttribute("aria-label"));
const button = (name: string | RegExp) =>
  within(screen.getByTestId("actions")).getByRole("button", { name }) as HTMLButtonElement;
const ours = (i: number) =>
  within(screen.getByTestId("ours")).getByTestId(`meld-${i}`) as HTMLButtonElement;
const prompt = () => screen.getByTestId("prompt").textContent?.trim();

describe("drawing", () => {
  it("draws from the mazo or takes the pozo", async () => {
    const on = table(makeView({ phase: "robar" }));
    expect(prompt()).toBe("Robá del mazo o llevate todo el pozo");
    await fireEvent.click(screen.getByTestId("mazo"));
    expect(on.onDraw).toHaveBeenCalledOnce();
    await fireEvent.click(screen.getByTestId("pozo"));
    expect(on.onTake).toHaveBeenCalledOnce();
  });

  it("leaves an empty pozo alone, and nothing goes down before drawing", async () => {
    table(makeView({ phase: "robar", pozo: [] }));
    expect(prompt()).toBe("Robá una ficha del mazo");
    expect((screen.getByTestId("pozo") as HTMLButtonElement).disabled).toBe(true);
    await pick("4 azul", "4 rojo", "4 amarillo");
    expect(button("Bajar").disabled).toBe(true);
    expect(button("Tirar").disabled).toBe(true);
  });

  it("changes the first tile when the server lets it", async () => {
    const on = table(makeView({ can_swap: true }));
    await fireEvent.click(button("Otra ficha"));
    expect(on.onSwap).toHaveBeenCalledOnce();
    document.body.innerHTML = "";
    table(makeView());
    expect(button("Otra ficha").disabled).toBe(true);
  });
});

describe("laying down", () => {
  it("lays a new juego", async () => {
    const on = table(makeView());
    await pick("4 azul", "4 rojo", "4 amarillo");
    await fireEvent.click(button("Bajar"));
    expect(on.onLay).toHaveBeenCalledWith([{ tiles: tiles("4a 4r 4m"), meld: null }]);
  });

  it("adds to the one juego that takes them, by the button or on the juego", async () => {
    const on = table(makeView());
    await pick("8 negro", "9 negro");
    expect(ours(1).disabled).toBe(true);
    await fireEvent.click(button("Bajar"));
    await fireEvent.click(ours(0));
    expect(on.onLay.mock.calls).toEqual([
      [[{ tiles: tiles("8n 9n"), meld: 0 }]],
      [[{ tiles: tiles("8n 9n"), meld: 0 }]],
    ]);
  });

  it("asks which juego when several take it", async () => {
    const on = table(makeView());
    await pick("8 negro");
    expect(prompt()).toBe("Tocá el juego donde la querés poner");
    expect(button("Bajar").disabled).toBe(true);
    await fireEvent.click(ours(1));
    expect(on.onLay).toHaveBeenCalledWith([{ tiles: tiles("8n"), meld: 1 }]);
  });

  it("says why the tiles picked can't go down", async () => {
    table(makeView());
    await pick("4 azul", "12 rojo");
    expect(prompt()).toBe("Un juego lleva tres fichas o más");
    await pick("1 amarillo");
    expect(prompt()).toBe("Seguidas de un color, o todas del mismo número");
    expect(button("Bajar").disabled).toBe(true);
  });

  it("keeps two tiles until the side can close (U8.3)", async () => {
    const my_tiles = tiles("4a 4r 4m 12r");
    const stuck = side(["5n 6n 7n"], { muerto: true });
    table(makeView({ my_tiles, sides: [stuck, side()] }));
    await pick("4 azul", "4 rojo", "4 amarillo");
    expect(prompt()).toBe("Todavía no podés cerrar: guardá dos fichas");
    expect(button("Bajar").disabled).toBe(true);
    document.body.innerHTML = "";
    const free = side(["5n 6n 7n 8n 9n 10n 11n"], { muerto: true });
    table(makeView({ my_tiles, sides: [free, side()] }));
    await pick("4 azul", "4 rojo", "4 amarillo");
    expect(button("Bajar").disabled).toBe(false);
  });

  it("lets the tiles that make the canasta leave one", async () => {
    const almost = side(["5n 6n 7n 8n 9n"], { muerto: true });
    const on = table(makeView({ my_tiles: tiles("10n 11n 4a"), sides: [almost, side()] }));
    await pick("10 negro", "11 negro");
    await fireEvent.click(button("Bajar"));
    expect(on.onLay).toHaveBeenCalledOnce();
  });
});

describe("ending the turn", () => {
  it("throws the one tile picked, by the button or on the pozo", async () => {
    const on = table(makeView());
    expect(button("Tirar").disabled).toBe(true);
    await pick("12 rojo");
    await fireEvent.click(button("Tirar"));
    await fireEvent.click(screen.getByTestId("pozo"));
    expect(on.onThrow.mock.calls).toEqual([[tiles("12r")[0]], [tiles("12r")[0]]]);
    await pick("4 azul");
    expect(button("Tirar").disabled).toBe(true);
  });

  it("won't throw the tile just taken alone, nor the last one before closing", async () => {
    table(makeView({ barred: tiles("12r")[0] as never }));
    await pick("12 rojo");
    expect(prompt()).toBe("Esa la acabás de levantar: tirá otra");
    expect(button("Tirar").disabled).toBe(true);
    document.body.innerHTML = "";
    const stuck = side(["5n 6n 7n"], { muerto: true });
    table(makeView({ my_tiles: tiles("12r"), sides: [stuck, side()] }));
    await pick("12 rojo");
    expect(button("Tirar").disabled).toBe(true);
  });

  it("sends one move at a time", async () => {
    let done = () => {};
    const onThrow = vi.fn(() => new Promise<void>((r) => (done = r)));
    table(makeView(), [], { onThrow });
    await pick("12 rojo");
    await fireEvent.click(button("Tirar"));
    await fireEvent.click(button("Tirar"));
    expect(onThrow).toHaveBeenCalledOnce();
    done();
    await waitFor(() => expect(button("Tirar").disabled).toBe(false));
  });

  it("lets tiles be picked out of turn, and nothing sent", async () => {
    table(makeView({ to_act: 1 }));
    expect(prompt()).toBe("Juega Beto");
    await pick("12 rojo");
    expect(button("Tirar").disabled).toBe(true);
  });
});

describe("the rack", () => {
  const names = () =>
    hand()
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label"));

  it("sorts by colour or by number", async () => {
    table(makeView({ my_tiles: tiles("9r 4a 9n 4n") }));
    expect(names()).toEqual(["4 negro", "9 negro", "4 azul", "9 rojo"]);
    await fireEvent.click(button("Ordenar por número"));
    expect(names()).toEqual(["4 negro", "4 azul", "9 negro", "9 rojo"]);
  });

  it("doesn't take the other copy of a tile for the one that left", async () => {
    const view = makeView({ my_tiles: tiles("9n 9n 12r 4a") });
    const { rerender } = render(BurakoTable, {
      props: { view, events: [], busy: false, thinking: false, beatSeat: null } as never,
    });
    await pick("9 negro", "12 rojo");
    await rerender({ view: { ...view, my_tiles: tiles("9n 12r 4a") } } as never);
    await waitFor(() => expect(picked()).toEqual(["12 rojo"]));
    await rerender({ view: { ...view, hand_number: 3 } } as never);
    await waitFor(() => expect(picked()).toEqual([])); // another hand
  });
});

describe("what the table tells", () => {
  it("shows both sides, their canastas and what they still need", () => {
    const rivals = side(["3r 4r 5r 6r 7r 8r 9r", "9n 9n 9a 9a 9r 9m *"], { muerto: true });
    table(makeView({ sides: [side(), rivals] }));
    const theirs = within(screen.getByTestId("rivals"));
    expect(theirs.getByRole("button", { name: /^Canasta pura, 7 fichas/ })).toBeTruthy();
    expect(theirs.getByRole("button", { name: /^Canasta impura, 7 fichas/ })).toBeTruthy();
    expect(theirs.getByText("✓ canasta")).toBeTruthy();
    expect(theirs.getByText("✓ muerto")).toBeTruthy();
    const mine = within(screen.getByTestId("ours"));
    expect(mine.getByText("Nosotros")).toBeTruthy();
    expect(mine.getByText("○ muerto")).toBeTruthy();
    expect(screen.getByTestId("seat-2").textContent).toContain("compañero");
  });

  it("names the players mano a mano, and to someone watching", () => {
    table(makeView({ format: "mano_a_mano", seats: [seat(0), seat(1)] }));
    expect(within(screen.getByTestId("ours")).getByText("Tus juegos")).toBeTruthy();
    expect(within(screen.getByTestId("rivals")).getByText("Beto")).toBeTruthy();
    document.body.innerHTML = "";
    table(makeView({ me: null, my_tiles: [] }));
    expect(within(screen.getByTestId("ours")).getByText("Beto y Dani")).toBeTruthy();
    expect(screen.queryByTestId("my-hand")).toBeNull();
  });

  it("marks the hint on the tiles and says it", () => {
    const hint = { kind: "tirar", lays: [], tile: tiles("12r")[0] } as unknown as BurakoMove;
    table(makeView({ assisted: true, hint }));
    expect(screen.getByTestId("hint").textContent).toContain("Pista: tirá 12 rojo");
    const tile = hand().getByRole("button", { name: "12 rojo" });
    expect(within(tile).getByTestId("hint-mark")).toBeTruthy();
    expect(screen.getAllByTestId("hint-mark")).toHaveLength(2); // the tile and the button
  });

  it("says the big moments over the player", () => {
    table(makeView(), [ev("bajar", { seat: 2, meld: 0 }), ev("canasta", { seat: 2 })], {
      busy: true,
    });
    expect(screen.getByTestId("said-2").textContent).toBe("¡Canasta!");
  });

  const count = (points: number, extra = {}) => ({
    tiles: 0,
    canastas: 0,
    close: 0,
    muerto: 0,
    left: 0,
    points,
    ...extra,
  });
  const over = {
    phase: "terminada" as const,
    to_act: null,
    last_hand: {
      closer: 2,
      void: false,
      counts: [
        count(480, { tiles: 180, canastas: 200, close: 100 }),
        count(-115, { tiles: 45, muerto: -100, left: 60 }),
      ],
      left: [[], tiles("13r"), [], tiles("*")],
    },
  };

  it("counts the mano", () => {
    table(makeView(over));
    const panel = screen.getByTestId("hand-result");
    expect(panel.textContent).toContain("Cerró Caro");
    expect(screen.getByTestId("points-0").textContent).toBe("+480");
    expect(screen.getByTestId("points-1").textContent).toBe("−115");
    expect(within(panel).getByText("−60")).toBeTruthy(); // the tiles left are taken away
    expect(screen.getByTestId("left-1")).toBeTruthy();
    expect(screen.queryByTestId("left-2")).toBeNull();
  });

  it("says when a mano doesn't count (U9.2)", () => {
    const last_hand = { ...over.last_hand, closer: null, void: true };
    table(makeView({ ...over, last_hand } as never));
    expect(screen.getByText("Nadie hizo una canasta: la mano no vale")).toBeTruthy();
  });

  it("tells who won and where to go", () => {
    table(makeView({ ...over, finished: true, winner: 0, score: [3120, 900] }));
    expect(screen.getByText("¡Partida para Ana y Caro!")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/burako",
    );
  });
});

describe("burako's words and beats", () => {
  const view = makeView();

  it("tells each event", () => {
    const text = (kind: string, extra: Partial<BurakoEvent> = {}) =>
      eventText(ev(kind, { seat: 1, ...extra }), view);
    expect(text("reparto")).toBe("Se reparten las fichas: empieza Beto");
    expect(text("robar")).toBe("Beto roba del mazo");
    expect(text("levantar", { cards: tiles("9m 13a") as never })).toBe(
      "Beto se lleva el pozo: 2 fichas",
    );
    expect(text("cambiar", { card: tiles("3n")[0] as never })).toBe(
      "Beto deja 3 negro y roba otra",
    );
    expect(text("bajar", { cards: tiles("5n 6n *") as never })).toBe("Beto baja 5 6 comodín negro");
    expect(text("bajar", { cards: tiles("4a 4r 4m") as never })).toBe("Beto baja 4 4 4");
    expect(text("canasta", { pure: true })).toBe("¡Canasta pura de Beto!");
    expect(text("canasta", { pure: false })).toBe("Canasta impura de Beto");
    expect(text("tirar", { card: tiles("3n")[0] as never })).toBe("Beto tira 3 negro");
    expect(text("muerto", { direct: true })).toContain("toma el muerto y sigue");
    expect(text("muerto", { direct: false })).toBe("Beto se queda sin fichas y toma el muerto");
    expect(text("cerrar")).toBe("Beto cierra la mano");
    expect(text("sin_mazo", { seat: null })).toBe("Se acabó el mazo: termina la mano");
    expect(text("fin_mano")).toBeNull();
    expect(teamName({ seats: [seat(0), seat(1)] } as never, 0)).toBe("Ana");
  });

  it("puts every hint into words", () => {
    const hint = (kind: string, extra = {}) =>
      hintText({ kind, lays: [], tile: null, ...extra } as unknown as BurakoMove);
    expect(hint("robar")).toBe("Pista: robá del mazo");
    expect(hint("levantar")).toBe("Pista: llevate el pozo");
    expect(hint("cambiar")).toBe("Pista: pedí otra ficha");
    const lays = [
      { tiles: tiles("5n 6n 7n"), meld: null },
      { tiles: tiles("9a"), meld: 0 },
    ];
    expect(hint("bajar", { lays })).toBe("Pista: bajá 5 6 7 negro");
  });

  it("lets the others think before they take tiles, and holds the close", () => {
    const step = (seat: number | null, ...kinds: string[]) => ({
      index: 1,
      seat,
      events: kinds.map((k) => ev(k, { seat })),
      view,
    });
    expect(stepBeat(step(1, "robar"), 0)).toMatchObject({ think: TIMES.think.ms, ms: 650 });
    expect(stepBeat(step(0, "robar"), 0)).toMatchObject({ think: 0, ms: 650 - TIMES.think.ms });
    expect(stepBeat(step(1, "bajar", "canasta"), 0)).toMatchObject({ kind: "canasta", ms: 1300 });
    expect(stepBeat(step(1, "bajar", "muerto"), 0)).toMatchObject({ kind: "muerto", ms: 1500 });
    expect(stepBeat(step(1, "tirar", "cerrar", "fin_mano"), 0)).toMatchObject({ ms: TIMES.end.ms });
    expect(stepBeat(step(null, "reparto"), 0)).toMatchObject({ kind: "reparto", seat: null });
  });
});
