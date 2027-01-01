import { DEFAULT_TIMING, paceOf } from "$lib/animation";
import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import { isLocalRequest } from "$lib/local/server";
import EscobaTable from "./EscobaTable.svelte";
import { stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText, teamName } from "./text";
import type { EscobaEvent, EscobaView, TeamCount } from "./types";

const c = (number: number, suit: string) => ({ number, suit, effect: null, shown_as: null });
const ev = (kind: string, extra: Partial<EscobaEvent> = {}): EscobaEvent => ({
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

function seat(i: number, name: string, team: number, cards = 3) {
  return {
    seat: i,
    name,
    character: "roca" as const,
    marker: null,
    kind: i === 0 ? ("human" as const) : ("bot" as const),
    joined: true,
    online: true,
    forfeit_at: null,
    team,
    cards,
  };
}

function makeView(extra: Partial<EscobaView> = {}): EscobaView {
  return {
    id: "e1",
    game: "escoba",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [seat(0, "Ana", 0), seat(1, "Beto", 1)],
    score: [4, 7],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [],
    me: 0,
    step: 5,
    format: "mano_a_mano",
    target: 15,
    teams: 2,
    hand_number: 2,
    dealer: 1,
    table: [c(5, "copa"), c(3, "basto"), c(10, "oro")],
    my_cards: [c(7, "oro"), c(12, "espada"), c(2, "copa")],
    stock: 24,
    piles: [2, 0],
    escobas: [0, 0],
    moves: [
      { card: c(7, "oro"), take: [c(5, "copa"), c(3, "basto")], escoba: false },
      { card: c(12, "espada"), take: [c(5, "copa")], escoba: false },
      { card: c(2, "copa"), take: [c(3, "basto"), c(10, "oro")], escoba: false },
    ],
    last_count: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as EscobaView;
}

function table(view: EscobaView, onPlay = vi.fn(), events: EscobaEvent[] = []) {
  render(EscobaTable, {
    props: { view, events, busy: false, thinking: false, beatSeat: null, onPlay },
  });
  return onPlay;
}

describe("the escoba table", () => {
  const hand = (name: RegExp) =>
    within(screen.getByTestId("my-hand")).getByRole("button", { name });
  const felt = (name: string) => within(screen.getByTestId("mesa")).getByRole("button", { name });
  const take = (name = /Llevarse/) => screen.getByRole<HTMLButtonElement>("button", { name });
  const tap = (el: HTMLElement) => fireEvent.click(el);

  it("picks with a card the only thing that it can lift, and plays it with the button", async () => {
    const onPlay = table(makeView());
    expect(screen.getByText(/Te toca/)).toBeTruthy();
    expect(take().disabled).toBe(true);
    await tap(hand(/7 de oros/));
    expect(screen.getByTestId("sum").textContent).toMatch(/7 \+ 5 \+ 3 =\s*15/);
    expect(felt("5 de copas").getAttribute("aria-pressed")).toBe("true");
    await tap(take());
    expect(onPlay).toHaveBeenCalledWith(c(7, "oro"), [c(5, "copa"), c(3, "basto")]);
  });

  it("plays it on a second tap too", async () => {
    const onPlay = table(makeView());
    await tap(hand(/12 de espadas/));
    await tap(hand(/12 de espadas/));
    expect(onPlay).toHaveBeenCalledWith(c(12, "espada"), [c(5, "copa")]);
  });

  it("lets the player pick off the felt what to lift, and plays it only at 15", async () => {
    const two = { card: c(7, "oro"), escoba: false };
    const moves = [
      { ...two, take: [c(5, "copa"), c(3, "basto")] },
      { ...two, take: [c(10, "oro")] },
    ];
    const onPlay = table(makeView({ moves }));
    await tap(hand(/7 de oros/));
    await tap(felt("5 de copas"));
    expect(screen.getByTestId("sum").textContent).toContain("para 15");
    expect(take().disabled).toBe(true);
    await tap(felt("3 de bastos"));
    await tap(take());
    expect(onPlay).toHaveBeenCalledWith(c(7, "oro"), moves[0].take);
  });

  it("leaves on the table a card that lifts nothing, and says so", async () => {
    const onPlay = table(makeView({ moves: [{ card: c(2, "copa"), take: [], escoba: false }] }));
    await tap(hand(/2 de copas/));
    expect(screen.getByTestId("sum").textContent).toContain("queda en la mesa");
    await tap(screen.getByRole("button", { name: /Dejarla en la mesa/ }));
    expect(onPlay).toHaveBeenCalledWith(c(2, "copa"), []);
  });

  it("is played with the keys, which Tab hides", async () => {
    const onPlay = table(makeView());
    expect(within(screen.getByTestId("my-hand")).getAllByTestId("key")).toHaveLength(3);
    await fireEvent.keyDown(window, { key: "Tab" });
    expect(screen.queryAllByTestId("key")).toEqual([]);
    await fireEvent.keyDown(window, { key: "Tab" });
    await fireEvent.keyDown(window, { key: "2" });
    await fireEvent.keyDown(window, { key: "Enter" });
    expect(onPlay).toHaveBeenCalledWith(c(12, "espada"), [c(5, "copa")]);
  });

  it("plays a card let go over the felt", async () => {
    const onPlay = table(makeView());
    const card = hand(/12 de espadas/);
    const at = (type: string, x: number, y: number) =>
      fireEvent(card, new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
    await at("pointerdown", 0, 300);
    await at("pointermove", 0, 100);
    await at("pointerup", 0, 100);
    expect(onPlay).toHaveBeenCalledWith(c(12, "espada"), [c(5, "copa")]);
  });

  it("shows a lesson's hint, on its card and in words", () => {
    const hint = { card: c(2, "copa"), take: [c(3, "basto"), c(10, "oro")], escoba: false };
    table(makeView({ assisted: true, hint }));
    expect(screen.getByTestId("hint").textContent).toContain(
      "Pista: jugá el 2 de copas y levantá 3 de bastos + 10 de oros.",
    );
    expect(screen.getAllByTestId("hint-card")).toHaveLength(1);
  });

  it("hints a card that stays on the table, and nothing off turn", () => {
    const hint = { card: c(12, "espada"), take: [], escoba: false };
    table(makeView({ assisted: true, hint }));
    expect(screen.getByTestId("hint").textContent).toContain("queda en la mesa");
  });

  it("shows no hint when it isn't your turn", () => {
    const hint = { card: c(12, "espada"), take: [], escoba: false };
    table(makeView({ assisted: true, hint, to_act: 1 }));
    expect(screen.queryByTestId("hint")).toBeNull();
  });

  it("lets nothing be played out of turn", async () => {
    const onPlay = table(makeView({ to_act: 1 }));
    expect(screen.getByText("Juega Beto")).toBeTruthy();
    expect((hand(/7 de oros/) as HTMLButtonElement).disabled).toBe(true);
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("tells the move on screen in words, an escoba louder", () => {
    const view = makeView({ to_act: 1 });
    table(view, vi.fn(), [
      ev("jugar", { seat: 1, card: c(5, "oro"), cards: [c(10, "copa")] }),
      ev("escoba", { seat: 1 }),
    ]);
    expect(screen.getByText("¡Escoba de Beto!")).toBeTruthy();
  });

  const count = (team: number, total: number): TeamCount => ({
    team,
    cards: 20,
    oros: 5,
    siete_de_oro: team === 0,
    setenta: 70,
    escobas: team,
    points_cartas: 0,
    points_oros: 0,
    points_siete: team === 0 ? 1 : 0,
    points_setenta: 0,
    total,
  });
  const over = {
    to_act: null,
    last_count: [count(0, 1), count(1, 1)],
    my_cards: [],
    moves: [],
  };

  it("shows the count between hands", () => {
    table(makeView(over));
    expect(screen.getByTestId("count").textContent).toContain("Siete de oro");
    expect(screen.queryByTestId("game-over")).toBeNull();
  });

  it("ends with who won, what stood out and the last count", () => {
    const stats = (seat: number, escobas: number) => ({
      seat,
      cards: 60,
      escobas,
      best_escobas: escobas,
      sietes: seat,
    });
    table(
      makeView({
        ...over,
        score: [16, 8],
        finished: true,
        winner: 0,
        player_stats: [stats(0, 3), stats(1, 1)],
      }),
    );
    expect(screen.getByRole("heading", { name: "¡Ganaste!" })).toBeTruthy();
    expect(screen.getByTestId("end-escobas").textContent).toContain("Ana hizo 3 escobas");
    expect(screen.getByTestId("end-sietes").textContent).toContain("Beto");
    expect(screen.getByRole("tab", { name: "La cuenta" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe(
      "/escoba",
    );
  });
});

describe("escoba's Modo Fiesta", () => {
  const party = (extra = {}) => ({
    intensity: "normal" as const,
    slots: 5,
    revealed: [{ id: "escoba_doble", side: null, at: 5 }],
    progress: 11,
    next_at: 10,
    stage: { id: "escoba_doble", side: null, at: 0 },
    stage_hands: null,
    permanents: [],
    ...extra,
  });

  it("shows the deck at the table and what each modifier does on a tap", async () => {
    table(makeView({ party: party() }));
    const strip = screen.getByTestId("party-strip");
    // one face up, four still face down
    expect(strip.querySelectorAll("svg[role=img]")).toHaveLength(5);
    await fireEvent.click(screen.getByRole("button", { name: "Modo Fiesta" }));
    const panel = screen.getByTestId("party-panel");
    expect(panel.textContent).toContain("Escoba doble");
    expect(panel.textContent).toContain("Cada escoba vale dos puntos.");
    expect(panel.textContent).toContain("a los 10 puntos");
  });

  it("names the team that got a modifier", async () => {
    const view = makeView({
      party: party({ revealed: [{ id: "propina", side: 1, at: 5 }], stage: null }),
    });
    table(view);
    await fireEvent.click(screen.getByRole("button", { name: "Modo Fiesta" }));
    expect(screen.getByTestId("party-panel").textContent).toContain("Propina · Beto");
    expect(eventText(ev("modificador", { power: "propina", team: 1 }), view)).toBe(
      "Modificador: Propina para Beto",
    );
    expect(eventText(ev("modificador", { power: "escoba_doble" }), view)).toBe(
      "Modificador: Escoba doble",
    );
  });

  it("shows everyone's cards face up under a la vista", () => {
    table(makeView({ party: party(), open_hands: [[], [c(1, "oro"), c(4, "basto")]] }));
    expect(screen.getByTestId("open-hand-1").querySelectorAll("img")).toHaveLength(2);
  });
});

describe("escoba's words and beats", () => {
  it("names teams by their players", () => {
    const view = makeView({
      seats: [seat(0, "Ana", 0), seat(1, "Beto", 1), seat(2, "Caro", 0), seat(3, "Dani", 1)],
    });
    expect(teamName(view, 0)).toBe("Ana y Caro");
    expect(eventText(ev("jugar", { seat: 3, card: c(4, "copa") }), view)).toBe(
      "Dani tira el 4 de copas",
    );
    expect(eventText(ev("resultado", { team: 1 }), view)).toBe("¡Partida para Beto y Dani!");
  });

  it("gives others' moves a moment to think and an escoba more time", () => {
    const view = makeView();
    const mine = stepBeat({ index: 1, seat: 0, events: [ev("jugar")], view }, 0);
    const theirs = stepBeat({ index: 2, seat: 1, events: [ev("jugar"), ev("escoba")], view }, 0);
    expect(mine.think).toBe(0);
    expect(theirs.think).toBe(TIMES.think.ms * paceOf(DEFAULT_TIMING));
    expect(theirs.kind).toBe("jugar");
    expect(theirs.ms - theirs.think).toBeGreaterThan(mine.ms);
  });

  it("answers an offline escoba game's moves in this browser", () => {
    expect(isLocalRequest(new Request("http://x/api/escoba/local.ab/play"))).toBe(true);
    expect(isLocalRequest(new Request("http://x/api/escoba/ab12/play"))).toBe(false);
  });
});
