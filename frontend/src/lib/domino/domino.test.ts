import { fireEvent, render, screen, waitFor, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import DominoTable from "./DominoTable.svelte";
import { stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText, teamName } from "./text";
import type { DominoEvent, DominoMove, DominoView } from "./types";

const ev = (kind: string, extra: Partial<DominoEvent> = {}): DominoEvent =>
  ({ seat: null, kind, tile: null, side: null, points: null, team: null, ...extra }) as DominoEvent;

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
    team: i,
    tiles: 5,
    lacks: [],
    ...extra,
  };
}

const jugar = (a: number, b: number, side: "izquierda" | "derecha"): DominoMove => ({
  kind: "jugar",
  tile: { a, b },
  side,
});
const robar: DominoMove = { kind: "robar", tile: null, side: null };

function makeView(extra: Partial<DominoView> = {}): DominoView {
  return {
    id: "d1",
    game: "domino",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [seat(0), seat(1)],
    score: [12, 30],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    lobby_until: null,
    ended: null,
    events: [],
    me: 0,
    step: 5,
    format: "mano_a_mano",
    target: 100,
    teams: 2,
    hand_number: 2,
    opener: 1,
    salida: null,
    line: [
      { a: 3, b: 6 },
      { a: 6, b: 6 },
      { a: 6, b: 4 },
    ],
    first: 1,
    my_tiles: [
      { a: 3, b: 4 },
      { a: 1, b: 4 },
      { a: 0, b: 5 },
    ],
    pozo: 9,
    drawable: 7,
    moves: [jugar(3, 4, "izquierda"), jugar(3, 4, "derecha"), jugar(1, 4, "derecha")],
    assisted: false,
    hint: null,
    last_hand: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as DominoView;
}

function table(view: DominoView, events: DominoEvent[] = [], extra = {}) {
  const onPlay = vi.fn();
  const onDraw = vi.fn();
  render(DominoTable, {
    props: { view, events, busy: false, thinking: false, beatSeat: null, onPlay, onDraw, ...extra },
  });
  return { onPlay, onDraw };
}

const mine = (name: string) =>
  within(screen.getByTestId("my-hand")).getByRole("button", { name: new RegExp(name) });

describe("the dominó table", () => {
  it("plays a tile that goes at one end with one tap", async () => {
    const { onPlay } = table(makeView());
    await fireEvent.click(mine("Ficha 1-4"));
    expect(onPlay).toHaveBeenCalledWith({ a: 1, b: 4 }, "derecha");
  });

  it("asks which end when a tile goes at both", async () => {
    const { onPlay } = table(makeView());
    await fireEvent.click(mine("Ficha 3-4"));
    expect(onPlay).not.toHaveBeenCalled();
    expect(screen.getByTestId("prompt").textContent).toContain("¿De qué lado va el 4-3?");
    await fireEvent.click(screen.getByRole("button", { name: "Ponerla a la izquierda" }));
    expect(onPlay).toHaveBeenCalledWith({ a: 3, b: 4 }, "izquierda");
  });

  it("unpicks a tile tapped again", async () => {
    table(makeView());
    await fireEvent.click(mine("Ficha 3-4"));
    await fireEvent.click(mine("Ficha 3-4"));
    expect(screen.queryByRole("button", { name: "Ponerla a la izquierda" })).toBeNull();
  });

  it("doesn't ask when both ends have the same number", async () => {
    const { onPlay } = table(
      makeView({
        line: [{ a: 4, b: 4 }],
        first: 0,
        moves: [jugar(1, 4, "izquierda"), jugar(1, 4, "derecha")],
      }),
    );
    await fireEvent.click(mine("Ficha 1-4"));
    expect(onPlay).toHaveBeenCalledWith({ a: 1, b: 4 }, "derecha");
  });

  it("sends one move at a time", async () => {
    let done = () => {};
    const onPlay = vi.fn(() => new Promise<void>((r) => (done = r)));
    table(makeView(), [], { onPlay });
    await fireEvent.click(mine("Ficha 1-4"));
    await fireEvent.click(mine("Ficha 1-4"));
    expect(onPlay).toHaveBeenCalledOnce();
    done();
    await waitFor(() => expect((mine("Ficha 1-4") as HTMLButtonElement).disabled).toBe(false));
  });

  it("keeps the pozo in its place, usable only when there is nothing to play", async () => {
    table(makeView());
    expect((screen.getByTestId("pozo") as HTMLButtonElement).disabled).toBe(true);
    expect((mine("Ficha 0-5") as HTMLButtonElement).disabled).toBe(true);
  });

  it("draws from the pozo when no tile fits", async () => {
    const { onDraw } = table(makeView({ moves: [robar] }));
    expect(screen.getByTestId("prompt").textContent).toContain("No tenés 3 ni 4: robá del pozo");
    await fireEvent.click(screen.getByRole("button", { name: "Robar del pozo" }));
    expect(onDraw).toHaveBeenCalledOnce();
  });

  it("has no pozo in parejas, and marks the partner", () => {
    const seats = NAMES.map((_, i) => seat(i, { team: i % 2 }));
    table(makeView({ format: "parejas", seats, score: [0, 0], pozo: 0, drawable: 0 }));
    expect(screen.queryByTestId("pozo")).toBeNull();
    expect(screen.getByTestId("seat-2").textContent).toContain("compañero");
    expect(screen.getByTestId("seat-1").textContent).not.toContain("compañero");
    expect(screen.getByTestId("score").textContent).toContain("Ana y Caro");
  });

  it("says what opens the mano", () => {
    const open = {
      line: [],
      first: 0,
      my_tiles: [{ a: 6, b: 6 }],
      moves: [jugar(6, 6, "derecha")],
    };
    table(makeView({ ...open, salida: { a: 6, b: 6 } }));
    expect(screen.getByTestId("prompt").textContent).toContain("Salís con el 6-6");
  });

  it("lets nothing be played out of turn", () => {
    table(makeView({ to_act: 1, moves: [] }));
    expect(screen.getByTestId("prompt").textContent).toContain("Juega Beto");
    expect((mine("Ficha 1-4") as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows the hint and what the others lack in assisted mode only", async () => {
    const seats = [seat(0), seat(1, { lacks: [2, 5] })];
    table(makeView({ seats }));
    expect(screen.queryByTestId("lacks-1")).toBeNull();
    document.body.innerHTML = "";
    table(makeView({ seats, assisted: true, hint: jugar(3, 4, "izquierda") }));
    expect(screen.getByTestId("lacks-1").textContent).toBe("sin 2, 5");
    expect(screen.getByTestId("hint").textContent).toContain("jugá el 4-3 a la izquierda");
    expect(within(mine("Ficha 3-4")).getByTestId("hint-tile")).toBeTruthy();
    await fireEvent.click(mine("Ficha 3-4"));
    const left = screen.getByRole("button", { name: /Ponerla a la izquierda/ });
    expect(left.textContent).toContain("💡");
  });

  it("says a pass over the player, and a dominó", () => {
    table(makeView(), [ev("pasar", { seat: 1 })], { busy: true });
    expect(screen.getByTestId("said-1").textContent).toBe("¡Paso!");
    expect(screen.getByText("Beto pasa")).toBeTruthy();
  });

  it("shows how the mano ended between manos", () => {
    const last_hand = {
      out: null,
      winner: 0,
      points: [7, 0],
      left: [[{ a: 1, b: 2 }], [{ a: 5, b: 5 }]],
    };
    table(makeView({ to_act: null, moves: [], last_hand }));
    const panel = screen.getByTestId("hand-result");
    expect(panel.textContent).toContain("Cierre");
    expect(panel.textContent).toContain("7 puntos para Ana");
    expect(screen.getByTestId("left-1").textContent).toContain("10 puntos en la mano");
    expect(
      within(screen.getByTestId("left-1")).getByRole("img", { name: "Ficha 5-5" }),
    ).toBeTruthy();
  });

  it("tells a tie, and at the end who won and where to go", () => {
    const tie = {
      out: null,
      winner: null,
      points: [0, 0],
      left: [[{ a: 1, b: 2 }], [{ a: 0, b: 3 }]],
    };
    table(makeView({ to_act: null, moves: [], last_hand: tie }));
    expect(screen.getByTestId("hand-result").textContent).toContain("nadie anota");
    document.body.innerHTML = "";
    const out = { out: 1, winner: 1, points: [0, 8], left: [[{ a: 4, b: 4 }], []] };
    table(
      makeView({
        to_act: null,
        moves: [],
        last_hand: out,
        finished: true,
        winner: 1,
        score: [12, 102],
      }),
    );
    expect(screen.getByText("¡Partida para Beto!")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/domino",
    );
  });
});

describe("dominó's words and beats", () => {
  const view = makeView();

  it("tells each event", () => {
    expect(eventText(ev("reparto", { seat: 1 }), view)).toBe("Se reparte: sale Beto");
    expect(eventText(ev("jugar", { seat: 0, tile: { a: 2, b: 5 } }), view)).toBe("Ana pone el 5-2");
    expect(eventText(ev("robar", { seat: 0 }), view)).toBe("Ana roba una ficha");
    expect(eventText(ev("domino", { seat: 0 }), view)).toBe("¡Dominó de Ana!");
    expect(eventText(ev("cierre"), view)).toBe("Cierre: nadie puede jugar");
    expect(eventText(ev("resultado", { team: 1 }), view)).toBe("¡Partida para Beto!");
    expect(eventText(ev("fin_mano"), view)).toBeNull();
    expect(teamName(view, 0)).toBe("Ana");
  });

  it("gives the others a moment to think, and the end of a mano more time", () => {
    const step = (seat: number, ...kinds: string[]) =>
      ({ index: 1, seat, view, events: kinds.map((k) => ev(k)) }) as Parameters<typeof stepBeat>[0];
    expect(stepBeat(step(0, "jugar"), 0).think).toBe(0);
    expect(stepBeat(step(1, "jugar"), 0).think).toBe(TIMES.think.ms);
    expect(stepBeat(step(1, "pasar"), 0).think).toBe(0);
    const last = stepBeat(step(0, "jugar", "domino", "fin_mano"), 0);
    expect(last.ms).toBeGreaterThan(stepBeat(step(0, "jugar"), 0).ms);
  });
});
