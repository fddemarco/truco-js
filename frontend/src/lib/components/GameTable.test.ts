import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameAction, GameView } from "$lib/api/client";
import type { Beat } from "$lib/animation";
import { avatarSrc, CHARACTERS, characterFor } from "$lib/avatar/avatar";
import { updateProfile } from "$lib/profile.svelte";
import GameTable from "./GameTable.svelte";

/**
 * Shown: in the page and not inside a part that is switched off. The table keeps every part in
 * the page and switches them off ($lib/view `off`), so absent means not shown.
 */
const shown = (el: Element | null | undefined) => !!el && !el.closest("[data-off]");
const shownText = (text: string | RegExp) => screen.queryAllByText(text).filter(shown);

const action = (kind: GameAction["kind"], extra: Partial<GameAction> = {}): GameAction => ({
  kind,
  card: null,
  number: null,
  sena: null,
  power: null,
  target: null,
  suit: null,
  ...extra,
});

function makeView(overrides: Partial<GameView> = {}): GameView {
  return {
    id: "g",
    game: "truco",
    mode: "strict",
    format: "reglamento",
    version: 1,
    server_ms: Date.now(),
    started: true,
    seats: Array.from({ length: 6 }, (_, i) => ({
      seat: i,
      team: i % 2,
      number: 1,
      name: `P${i}`,
      character: CHARACTERS[i],
      marker: i === 1 ? ("ancla" as const) : null,
      kind: i === 0 ? "human" : "bot",
      joined: true,
      online: true,
      in_play: true,
      active: true,
      cards_left: 3,
      shown: [],
      played: [],
    })),
    team_names: ["Los Pumas", "Los Teros"],
    score: [3, 7],
    target: 30,
    malas_max: 15,
    hand_number: 2,
    hand_kind: "redonda",
    dealer: 5,
    mano: 0,
    pie: 5,
    phase: "playing",
    to_act: 0,
    duel: null,
    rounds: [[]],
    results: [],
    pending: [],
    envido_calls: [],
    truco_level: 0,
    truco_accepted: 0,
    envido: null,
    declarations: {},
    deal_at: null,
    pies: [null, null],
    stats: [],
    can_deal: false,
    result: null,
    events: [
      {
        seat: 1,
        kind: "truco",
        card: null,
        cards: null,
        number: null,
        points: null,
        upheld: null,
        stakes: null,
        tantos: null,
        hand_kind: null,
        power: null,
        target: null,
        team: null,
      },
    ],
    senas: [],
    looks: [],
    me: 0,
    my_tanto: null,
    my_cards: [
      { number: 1, suit: "espada" },
      { number: 4, suit: "oro" },
    ],
    actions: [
      action("jugar", { card: { number: 1, suit: "espada" } }),
      action("quiero"),
      action("no_quiero"),
    ],
    senas_seen: [],
    party: null,
    step: 0,
    steps: [],
    base: null,
    ...overrides,
  };
}

function setup(view: GameView, extra = {}) {
  const onAct = vi.fn();
  const onSena = vi.fn();
  render(GameTable, { view, viewer: 0, onAct, onSena, ...extra });
  return { onAct, onSena };
}

afterEach(() => vi.useRealTimers());

describe("GameTable", () => {
  it("shows a bot's marker on top of its picture, and none on the others", () => {
    setup(makeView());
    const markers = screen.getAllByTestId("marker");
    expect(markers.map((m) => m.dataset.marker)).toEqual(["ancla"]);
    expect(markers[0].getAttribute("alt")).toBe("Ancla");
  });

  it("plays a card that is legal and disables the others", async () => {
    const { onAct } = setup(makeView());
    const ancho = screen.getByRole("button", { name: "1 de espadas" }) as HTMLButtonElement;
    const cuatro = screen.getByRole("button", { name: "4 de oros" }) as HTMLButtonElement;
    expect(cuatro.disabled).toBe(true);
    await fireEvent.click(ancho);
    expect(onAct).toHaveBeenCalledWith(action("jugar", { card: { number: 1, suit: "espada" } }));
  });

  it("answers with the canto buttons", async () => {
    const { onAct } = setup(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "No quiero" }));
    expect(onAct).toHaveBeenCalledWith(action("no_quiero"));
  });

  it("declares the real tanto in one click, other numbers behind a toggle", async () => {
    const declarations = [27, 31].map((n) => action("declarar", { number: n }));
    const view = makeView({ my_tanto: 27, actions: [...declarations, action("son_buenas")] });
    const { onAct } = setup(view);
    expect(screen.getByText("Tu tanto: 27")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Son buenas" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "31" })).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Otro número" }));
    await fireEvent.click(screen.getByRole("button", { name: "31" }));
    expect(onAct).toHaveBeenCalledWith(action("declarar", { number: 31 }));
    await fireEvent.click(screen.getByRole("button", { name: "Declarar 27" }));
    expect(onAct).toHaveBeenLastCalledWith(action("declarar", { number: 27 }));
  });

  it("shows every number when the tanto is unknown", async () => {
    const view = makeView({ actions: [action("declarar", { number: 31 })] });
    const { onAct } = setup(view);
    await fireEvent.click(screen.getByRole("button", { name: "31" }));
    expect(onAct).toHaveBeenCalledWith(action("declarar", { number: 31 }));
  });

  it("shuffles and counts down to the next mano, with nothing to cut", () => {
    const view = makeView({ can_deal: true, actions: [], to_act: null });
    setup(view, { nextDeal: { endsAt: Date.now() + 2500 } });
    expect(screen.getByTestId("mazo-deck").dataset.state).toBe("shuffling");
    expect(screen.getByTestId("next-deal").textContent).toMatch(/3 s/);
    expect(screen.queryByRole("button", { name: /Cortar/ })).toBeNull();
  });

  it("shows the score, the result and, when asked for, the moves", async () => {
    setup(makeView({ result: { kind: "deportivo", winner: 1 }, score: [22, 30] }));
    expect(screen.getByTestId("score-1").textContent).toBe("30");
    // The log shows only while hovered (no click); it shows who by their avatar.
    expect(shown(screen.getByTestId("events"))).toBe(false);
    await fireEvent.mouseEnter(screen.getByTestId("moves"));
    const log = screen.getByTestId("events");
    expect(shown(log)).toBe(true);
    expect(log.textContent).toContain("Truco");
    expect(within(log).getByRole("img", { name: "P1" })).toBeTruthy();
    await fireEvent.mouseLeave(screen.getByTestId("moves"));
    expect(shown(screen.getByTestId("events"))).toBe(false);
    expect(screen.getByRole("status").textContent).toContain("Ganaron Los Teros");
  });

  it("sends a seña held on the keyboard in interactive mode", async () => {
    vi.useFakeTimers();
    const { onSena } = setup(makeView({ mode: "interactive" }));
    await fireEvent.keyDown(window, { code: "Digit8" });
    vi.advanceTimersByTime(700);
    await fireEvent.keyUp(window, { code: "Digit8" });
    expect(onSena).toHaveBeenCalledWith("sena_12", "nariz", 700);
  });

  it("ignores seña keys in strict mode", async () => {
    const { onSena } = setup(makeView());
    await fireEvent.keyDown(window, { code: "Digit1" });
    await fireEvent.keyUp(window, { code: "Digit1" });
    expect(onSena).not.toHaveBeenCalled();
  });

  it("shows the viewer's seña on their face while its key is held, not the server's copy", async () => {
    const now = Date.now();
    const sena = (seat: number) => ({
      seat,
      sena: "sena_12" as const,
      spot: "nariz" as const,
      target: null,
      start_ms: now - 100,
      duration_ms: 5000,
    });
    const { onSena } = setup(
      makeView({ mode: "interactive", server_ms: now, senas: [sena(0), sena(2)] }),
    );
    const avatar = (seat: number) =>
      screen.getByTestId(`seat-${seat}`).querySelector("img[data-variant]")?.getAttribute("src");
    // The server's copy of the viewer's own seña is not replayed; a teammate beside is unseen.
    expect(avatar(0)).toBe(avatarSrc(characterFor(0)));
    expect(avatar(2)).toBe(avatarSrc(characterFor(2)));

    await fireEvent.keyDown(window, { code: "Digit8" });
    expect(avatar(0)).toBe(avatarSrc(characterFor(0), "sena_12"));
    expect(onSena).not.toHaveBeenCalled();
    await fireEvent.keyUp(window, { code: "Digit8" });
    expect(avatar(0)).toBe(avatarSrc(characterFor(0)));
    expect(onSena).toHaveBeenCalledOnce();
  });

  it("drops a held seña when the window loses focus, without sending it", async () => {
    const { onSena } = setup(makeView({ mode: "interactive" }));
    const avatar = () =>
      screen.getByTestId("seat-0").querySelector("img[data-variant]")?.getAttribute("src");
    await fireEvent.keyDown(window, { code: "Digit8" });
    expect(avatar()).toBe(avatarSrc(characterFor(0), "sena_12"));
    await fireEvent.blur(window);
    expect(avatar()).toBe(avatarSrc(characterFor(0)));
    await fireEvent.keyUp(window, { code: "Digit8" });
    expect(onSena).not.toHaveBeenCalled();
  });

  it("only shows the seña of the player across in focus, and pans with the arrows", async () => {
    const now = Date.now();
    const sena = (seat: number) => ({
      seat,
      sena: "sena_02" as const,
      spot: "ojo_derecho" as const,
      target: null,
      start_ms: now - 100,
      duration_ms: 5000,
    });
    // The viewer (seat 0) sits on side 0; across, from left to right: 5, 4, 3.
    const onLook = vi.fn();
    setup(makeView({ mode: "interactive", server_ms: now, senas: [sena(3), sena(5)] }), {
      onLook,
    });
    const avatar = (seat: number) =>
      screen.getByTestId(`seat-${seat}`).querySelector("img[data-variant]")?.getAttribute("src");
    expect(onLook).toHaveBeenLastCalledWith(5); // straight across first
    expect(avatar(5)).toBe(avatarSrc(characterFor(5), "sena_02"));
    expect(avatar(3)).toBe(avatarSrc(characterFor(3))); // not looking at 3 yet

    await fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight" });
    await fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight" });
    expect(onLook).toHaveBeenLastCalledWith(3);
    expect(avatar(3)).toBe(avatarSrc(characterFor(3), "sena_02"));
    expect(avatar(5)).toBe(avatarSrc(characterFor(5)));
    // Everyone but the player in focus and the viewer is dimmed alike, on either side.
    expect(screen.getByTestId("badge-1").dataset.look).toBe("dim");
    expect(screen.getByTestId("badge-5").dataset.look).toBe("dim");
    expect(screen.getByTestId("badge-0").dataset.look).toBe("focus");
    expect(avatar(1)).toBe(avatarSrc(characterFor(1)));
  });

  it("shows where the player across in focus is looking, among the viewer's side", async () => {
    // Seat 0's side, left to right: 0, 1, 2 (teams blue, red, blue). Across: 5, 4, 3.
    const looks = [5, null, null, 2, null, 0];
    setup(makeView({ mode: "interactive", looks }));
    const gaze = () => screen.queryByTestId("gaze");
    expect(within(screen.getByTestId("seat-5")).getByTestId("gaze")).toBeTruthy();
    expect(gaze()?.dataset.target).toBe("0");
    expect(gaze()?.getAttribute("aria-label")).toBe("P5 te mira a vos");
    const dots = [...gaze()!.querySelectorAll("[data-seat]")] as HTMLElement[];
    expect(dots.map((d) => d.dataset.seat)).toEqual(["0", "1", "2"]);
    expect(dots.map((d) => d.className.includes("bg-rose"))).toEqual([false, true, false]);
    expect(dots[0].className).toContain("ring-emerald");
    expect(dots[1].className).not.toContain("ring-emerald");

    // Only the player in focus shows it: turning to 4 (no look known) shows none.
    await fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight" });
    expect(gaze()).toBeNull();
    await fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight" });
    expect(within(screen.getByTestId("seat-3")).getByTestId("gaze").dataset.target).toBe("2");
  });

  it("shows no gaze without looks (strict mode)", () => {
    setup(makeView());
    expect(screen.queryByTestId("gaze")).toBeNull();
  });

  it("keeps every played card on its owner's stack", () => {
    const seats = makeView().seats.map((s) =>
      s.seat === 4
        ? {
            ...s,
            played: [
              { number: 7, suit: "oro" },
              { number: 3, suit: "copa" },
            ],
          }
        : s,
    );
    setup(makeView({ seats }));
    const stack = screen.getByTestId("stack-4");
    expect([...stack.querySelectorAll("img")].map((i) => i.getAttribute("alt"))).toEqual([
      "7 de oros",
      "3 de copas",
    ]);
  });

  it("stacks cards whose position plus number would collide (3 then 2 of a suit)", () => {
    // The crash of 2026-11-08: keys built as i + number + suit made both "3basto".
    const seats = makeView().seats.map((s) =>
      s.seat === 4
        ? {
            ...s,
            played: [
              { number: 3, suit: "basto" },
              { number: 2, suit: "basto" },
            ],
          }
        : s,
    );
    setup(makeView({ seats }));
    const stack = screen.getByTestId("stack-4");
    expect(stack.querySelectorAll("img")).toHaveLength(2);
  });

  it("shows a bot thinking before its move, and nothing of the move yet", () => {
    setup(makeView(), {
      busy: true,
      thinking: true,
      beat: { id: 7, seat: 3, kind: "truco", ms: 1500, think: 850 },
    });
    expect(shown(screen.getByLabelText("pensando"))).toBe(true);
    expect(shownText("¡Truco!")).toHaveLength(0);
    expect(screen.getByTestId("prompt").textContent).toContain("Juega P3");
  });

  it("says a canto out loud and blocks moves while beats play", () => {
    setup(makeView(), {
      busy: true,
      beat: { id: 1, seat: 3, kind: "truco", ms: 1500, think: 850 },
    });
    // by the speaker only: no banner across the table
    expect(shownText("¡Truco!")).toHaveLength(1);
    expect(screen.queryByLabelText("pensando")).toBeNull(); // done thinking
    expect(screen.getByTestId("prompt").textContent).toContain("Juega P3");
    expect(screen.queryByRole("button", { name: "Quiero" })).toBeNull();
    expect(screen.getByRole("button", { name: "1 de espadas" }).hasAttribute("disabled")).toBe(
      true,
    );
  });

  it("says each envido number over its player, 0.3 s apart, the best so far in gold", async () => {
    vi.useFakeTimers();
    const view = makeView({
      phase: "playing",
      envido: {
        calls: ["envido"],
        accepted: true,
        team: 1,
        points: 2,
        winner_seat: 3,
        tantos: { 0: 25, 1: null, 2: null, 3: 30 },
      },
    });
    const beat = { id: 9, seat: 3, kind: "envido_resuelto", ms: 2800, think: 0 } as Beat;
    const { rerender } = render(GameTable, { view, viewer: 0, busy: true, beat, onAct: vi.fn() });
    const el = (seat: number) => screen.getByTestId(`envido-said-${seat}`);
    const said = (seat: number) => (shown(el(seat)) ? el(seat) : null);
    await vi.advanceTimersByTimeAsync(0);
    expect(said(0)?.textContent).toContain("25");
    expect(said(0)?.dataset.best).toBe("true");
    expect(said(1)).toBeNull(); // not yet
    await vi.advanceTimersByTimeAsync(300);
    expect(said(1)?.textContent).toContain("Son buenas");
    expect(said(1)?.dataset.best).toBeUndefined();
    await vi.advanceTimersByTimeAsync(600);
    // 30 beats 25: the gold moves to it
    expect(said(3)?.textContent).toContain("30");
    expect(said(3)?.dataset.best).toBe("true");
    expect(said(0)?.dataset.best).toBeUndefined();
    expect(said(0)).not.toBeNull(); // the others stay up until the envido is over
    // no passing words as well
    expect(shownText("30")).toHaveLength(1);
    await rerender({ view, viewer: 0, busy: false, beat: null, onAct: vi.fn() });
    await vi.advanceTimersByTimeAsync(0);
    expect(said(0)).toBeNull();
    expect(said(3)).toBeNull();
  });

  it("keeps the declarations up while the envido is being declared", async () => {
    vi.useFakeTimers();
    setup(makeView({ phase: "declaring", declarations: { 0: 27, 1: 29 }, to_act: 2 }));
    await vi.advanceTimersByTimeAsync(300);
    expect(screen.getByTestId("envido-said-0").textContent).toContain("27");
    expect(screen.getByTestId("envido-said-1").dataset.best).toBe("true");
  });

  it("seats one against one face to face, with nobody to turn to", () => {
    const full = makeView();
    setup(
      makeView({
        format: "pica_pica",
        seats: full.seats.slice(0, 2),
        mode: "interactive",
        mano: 0,
        dealer: 1,
        pie: 1,
        pies: [0, 1],
      }),
    );
    expect(screen.getByTestId("seat-0")).toBeTruthy();
    expect(screen.getByTestId("seat-1")).toBeTruthy();
    expect(screen.queryByTestId("seat-2")).toBeNull();
    expect(screen.getByTestId("scene").querySelector('[data-focus="1"]')).toBeTruthy();
    for (const name of ["Mirar a la izquierda", "Mirar a la derecha"]) {
      expect((screen.getByRole("button", { name }) as HTMLButtonElement).disabled).toBe(true);
    }
  });

  it("sweeps the last mano's cards back to the mazo as a new mano is dealt", () => {
    setup(makeView(), {
      busy: true,
      swept: [2, 4],
      beat: { id: 8, seat: null, kind: "reparto", number: 2, ms: 2400, think: 0 },
    });
    expect(screen.getAllByTestId("sweep")).toHaveLength(2);
  });

  it("flies the card being played onto its stack", () => {
    const seats = makeView().seats.map((s) =>
      s.seat === 2 ? { ...s, played: [{ number: 12, suit: "basto" }] } : s,
    );
    setup(makeView({ seats }), {
      beat: {
        id: 2,
        seat: 2,
        kind: "jugar",
        card: { number: 12, suit: "basto" },
        ms: 700,
        think: 0,
      },
    });
    expect(screen.getByTestId("stack-2").querySelector(".fly")).not.toBeNull();
    expect(screen.getByTestId("stack-4").querySelector(".fly")).toBeNull();
  });

  it("tells the player what to do and how the mano stands", () => {
    setup(
      makeView({
        pending: [{ family: "truco", chanter: 1, in_turn: true, irregular: false }],
        truco_level: 1,
        results: [1],
        envido_calls: ["envido"],
      }),
    );
    const hint = screen.getByTestId("prompt");
    expect(hint.dataset.tone).toBe("answer");
    expect(hint.textContent).toContain("P1 cantó Truco");
    // The scoreboard marks how the truco and the envido stand, and the rondas won.
    expect(screen.getByTestId("marker-truco").dataset.state).toBe("sung");
    expect(screen.getByTestId("marker-envido").dataset.state).toBe("sung");
    const teros = screen.getByRole("group", { name: "Los Teros" });
    expect(teros.querySelectorAll('[data-ronda="won"]')).toHaveLength(1);
    // answers come first and stand out
    expect(
      within(screen.getByRole("group", { name: "Responder" })).getByRole("button", {
        name: "Quiero",
      }),
    ).toBeTruthy();
  });

  it("sends the cards of a player who goes to the mazo onto it", () => {
    setup(makeView(), {
      busy: true,
      beat: { id: 3, seat: 4, kind: "me_voy_al_mazo", ms: 1500, think: 850 },
    });
    expect(screen.getAllByTestId("to-mazo")).toHaveLength(3);
    expect(screen.getAllByText("Me voy al mazo").length).toBeGreaterThan(0);
  });

  it("lights up the card that won the ronda, with no banner", () => {
    const seats = makeView().seats.map((s) =>
      s.seat === 5 ? { ...s, played: [{ number: 1, suit: "espada" }] } : s,
    );
    setup(makeView({ seats }), {
      busy: true,
      beat: { id: 4, seat: 5, kind: "ronda", number: 1, ms: 1600, think: 0 },
    });
    expect(screen.queryByText("Ronda 1: gana P5")).toBeNull();
    expect(screen.getByTestId("stack-5").querySelector(".winner")).not.toBeNull();
  });

  it("logs rondas, envidos and the end of a mano in their own style", async () => {
    const ev = (kind: string, extra = {}) => ({
      seat: null,
      kind,
      card: null,
      cards: null,
      number: null,
      points: null,
      upheld: null,
      stakes: null,
      tantos: null,
      hand_kind: null,
      power: null,
      target: null,
      team: null,
      ...extra,
    });
    setup(
      makeView({
        events: [
          ev("truco", { seat: 1 }),
          ev("ronda", { seat: 0, number: 2 }),
          ev("envido_resuelto", { seat: 3, points: [0, 3] }),
          ev("fin_mano", { points: [1, 3] }),
        ],
      }),
    );
    await fireEvent.mouseEnter(screen.getByTestId("moves"));
    const log = screen.getByTestId("events");
    const row = (kind: string) => log.querySelector(`[data-kind="${kind}"]`)!;
    // the viewer gets their own conjugation, in their team's colour
    expect(row("ronda").textContent).toContain("Ronda 2: ganaste vos");
    expect(row("ronda").className).toContain("indigo");
    expect(row("envido_resuelto").textContent).toContain("+3");
    expect(row("fin_mano").textContent).toMatch(/Fin de la mano.*\+1.*\+3/);
    expect(row("truco").textContent).toContain("¡Truco!");
    // newest first
    expect(log.firstElementChild?.getAttribute("data-kind")).toBe("fin_mano");
  });
});

describe("GameTable, envido in the log", () => {
  const ev = (kind: string, extra = {}) => ({
    seat: null,
    kind,
    card: null,
    cards: null,
    number: null,
    points: null,
    upheld: null,
    stakes: null,
    tantos: null,
    hand_kind: null,
    power: null,
    target: null,
    team: null,
    ...extra,
  });

  it("says what an envido is worth, and everyone's envido once it is played", async () => {
    setup(
      makeView({
        me: null, // a spectator sees it too
        events: [
          ev("falta_envido", { seat: 1, stakes: [27, 20, 1] }),
          ev("quiero", { seat: 2 }),
          ev("envido_resuelto", {
            seat: 3,
            number: 31,
            points: [0, 27],
            tantos: [25, 7, null, 31, 28, 20],
          }),
        ],
      }),
    );
    await fireEvent.mouseEnter(screen.getByTestId("moves"));
    const log = screen.getByTestId("events");
    const stakes = (within(log).getByTestId("stakes").textContent ?? "").replace(/\s+/g, " ");
    expect(stakes).toMatch(/Quiero.*\+27.*\+20/); // a falta: one value per team
    expect(stakes).toMatch(/No quiero \+1/);
    const tantos = within(log).getByTestId("envido-tantos");
    expect(tantos.querySelector('[data-seat="3"]')?.textContent).toMatch(/P3\s*31/);
    expect(tantos.querySelector('[data-seat="2"]')?.textContent).toMatch(/Son buenas/);
    expect(log.querySelector('[data-kind="envido_resuelto"]')?.textContent).toContain("+27");
  });
});

describe("GameTable, more", () => {
  it("highlights the card winning the ronda so far, silver for a parda", () => {
    const played = (seat: number, number: number, suit: string) => ({
      seat,
      card: { number, suit },
    });
    const withCards = (plays: ReturnType<typeof played>[]) =>
      makeView({
        rounds: [plays],
        seats: makeView().seats.map((s) => {
          const p = plays.find((x) => x.seat === s.seat);
          return p ? { ...s, played: [p.card] } : s;
        }),
      });
    setup(withCards([played(0, 4, "copa"), played(1, 7, "oro"), played(2, 3, "basto")]));
    expect(
      screen.getByTestId("stack-1").querySelector("[data-lead]")?.getAttribute("data-lead"),
    ).toBe("lead");
    expect(screen.getByTestId("stack-2").querySelector("[data-lead]")).toBeNull();
  });

  it("marks mano and a pie per team, the viewer's lighter", () => {
    setup(makeView({ mano: 0, pie: 5, pies: [4, 5] }));
    expect(within(screen.getByTestId("badge-0")).getByTestId("role-mano")).toBeTruthy();
    const pie = (seat: number) =>
      within(screen.getByTestId(`badge-${seat}`)).getByTestId("role-pie");
    expect(pie(4).dataset.own).toBe("true"); // the viewer (seat 0) is on team 0
    expect(pie(5).dataset.own).toBe("false");
  });

  it("plays and sings from the keyboard", async () => {
    const { onAct } = setup(
      makeView({
        actions: [action("jugar", { card: { number: 4, suit: "oro" } }), action("truco")],
      }),
    );
    await fireEvent.keyDown(window, { code: "KeyD" }); // the second card in hand
    expect(onAct).toHaveBeenLastCalledWith(action("jugar", { card: { number: 4, suit: "oro" } }));
    await fireEvent.keyDown(window, { code: "KeyR" });
    expect(onAct).toHaveBeenLastCalledWith(action("truco"));
  });
});

describe("GameTable, keys and help", () => {
  afterEach(() => updateProfile({ keys: "qwerty", customKeys: {} }));

  it("follows the custom keys chosen in the settings", async () => {
    updateProfile({ keys: "custom", customKeys: { quiero: "KeyJ", card1: "KeyK" } });
    const { onAct } = setup(makeView());
    await fireEvent.keyDown(window, { code: "KeyJ" });
    expect(onAct).toHaveBeenLastCalledWith(action("quiero"));
    await fireEvent.keyDown(window, { code: "KeyK" }); // the first card
    expect(onAct).toHaveBeenLastCalledWith(
      action("jugar", { card: { number: 1, suit: "espada" } }),
    );
    expect(screen.getByRole("button", { name: "Quiero" }).getAttribute("aria-keyshortcuts")).toBe(
      "J",
    );
  });

  it("opens how to play from the menu, with the señas by meaning", async () => {
    setup(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "Cómo jugar" }));
    const senas = screen.getByTestId("howto-senas");
    expect(within(senas).getByText("Ancho de espadas")).toBeTruthy();
    expect(within(senas).getByText("Fruncir la nariz")).toBeTruthy();
    await fireEvent.click(screen.getByRole("tab", { name: "Controles" }));
    expect(screen.getByRole("radio", { name: /Cómoda/ }).getAttribute("aria-checked")).toBe("true");
  });

  it("fills the window in one layout; the corner button goes full screen and Escape steps out", async () => {
    setup(makeView());
    const scene = screen.getByTestId("scene");
    expect(scene.dataset.layout).toBe("desktop");
    expect(scene.dataset.immersive).toBe("false");
    const button = screen.getByRole("button", { name: "Pantalla completa" });
    expect(button.getAttribute("aria-keyshortcuts")).toBe("F11");
    await fireEvent.click(button);
    expect(scene.dataset.immersive).toBe("true");
    expect(screen.getByTestId("fullscreen-hint").textContent).toContain(
      "salir de pantalla completa",
    );
    await fireEvent.keyDown(window, { code: "Escape" });
    expect(scene.dataset.immersive).toBe("false");
    // Leaving says how to come back.
    expect(screen.getByTestId("fullscreen-hint").textContent).toContain(
      "volver a pantalla completa",
    );
    // Full screen or not, it is the same table: nothing was rebuilt.
    expect(screen.getByTestId("scene")).toBe(scene);
  });

  it("toggles full screen with F11, like the button", async () => {
    setup(makeView());
    const scene = screen.getByTestId("scene");
    await fireEvent.keyDown(window, { code: "F11" });
    expect(scene.dataset.immersive).toBe("true");
    await fireEvent.keyDown(window, { code: "F11" });
    expect(scene.dataset.immersive).toBe("false");
  });

  it("shows the keys in use while Tab is held", async () => {
    updateProfile({ keys: "custom", customKeys: { quiero: "KeyJ" } });
    setup(makeView());
    expect(shown(screen.getByTestId("keymap"))).toBe(false);
    await fireEvent.keyDown(window, { code: "Tab" });
    const map = screen.getByTestId("keymap");
    expect(shown(map)).toBe(true);
    const row = within(map).getByText("Quiero").closest("li")!;
    expect(row.textContent).toContain("J");
    expect(within(map).queryByText(/Señas/)).toBeNull(); // strict: no señas keys
    await fireEvent.keyUp(window, { code: "Tab" });
    expect(shown(screen.getByTestId("keymap"))).toBe(false);
  });

  it("opens the settings over the table, without bots", async () => {
    setup(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "Ajustes" }));
    const dialog = screen.getByRole("dialog", { name: "Ajustes" });
    expect(within(dialog).getByRole("tab", { name: "Sonido" }).getAttribute("aria-selected")).toBe(
      "true",
    );
    expect(within(dialog).queryByRole("tab", { name: "Bots" })).toBeNull();
    expect(screen.getByTestId("scene")).toBeTruthy(); // the game is still there
    await fireEvent.keyDown(window, { code: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Ajustes" })).toBeNull();
  });

  it("says nothing when it is the viewer's turn to play: the cards light up instead", () => {
    setup(makeView({ phase: "playing" }));
    expect(shown(screen.getByTestId("prompt"))).toBe(false);
    expect(screen.getByRole("button", { name: "1 de espadas" }).className).toContain("playable");
  });

  it("shows no end-of-mano banner: the points go on the scoreboard", () => {
    setup(makeView(), {
      busy: true,
      beat: { id: 6, seat: null, kind: "fin_mano", points: [0, 3], ms: 1600, think: 0 },
    });
    expect(screen.queryByText(/Fin de la mano/)).toBeNull();
  });
});

describe("GameTable's camera", () => {
  it("stays flat, so every played card can be hovered wherever the camera turns", async () => {
    // jsdom has no hit testing: read the component's own CSS. With preserve-3d, Chrome lost the
    // stacks on the side the camera turned away from (the rightmost ones when looking right).
    const source = (await import("./GameTable.svelte?raw")).default;
    expect(source).not.toMatch(/transform-style:\s*preserve-3d/);
  });
});

describe("GameTable on a phone", () => {
  afterEach(() => updateProfile({ controls: "keyboard" }));
  const mobile = { layout: "mobile" };
  const cantos = [action("truco"), action("envido"), action("me_voy_al_mazo")];

  it("lays the table out vertically, with how to answer in sight and the hand to swipe", () => {
    setup(makeView(), mobile);
    expect(screen.getByTestId("scene").dataset.layout).toBe("mobile");
    expect(screen.getByTestId("phone-score-1").textContent).toBe("7");
    expect(shown(screen.getByTestId("answer-gestures"))).toBe(true);
    expect(screen.getByTestId("answer-gestures").textContent).toContain("No quiero");
    expect(screen.getByTestId("swipe-hand")).toBeTruthy();
  });

  it("keeps every part in place: hints and panels switch off instead of coming and going", async () => {
    setup(makeView({ phase: "playing", actions: [action("jugar")] }), mobile);
    const parts = ["answer-gestures", "raise", "cantos-sheet", "prompt"].map((id) =>
      screen.getByTestId(id),
    );
    // Nothing to answer, no raise, no panel open, and the prompt hides on the viewer's move.
    expect(parts.map(shown)).toEqual([false, false, false, false]);
    const menu = screen.getByRole("menu", { hidden: true });
    expect(shown(menu)).toBe(false);
    await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
    expect(screen.getByRole("menu")).toBe(menu);
    // An open panel closes with the backdrop; the same panel switches off.
    await fireEvent.click(screen.getAllByRole("button", { name: "Cerrar" })[0]);
    expect(shown(menu)).toBe(false);
  });

  it("plays a card with a double tap", async () => {
    const { onAct } = setup(makeView(), mobile);
    const ancho = screen.getByRole("option", { name: "1 de espadas" });
    for (let i = 0; i < 2; i++) {
      await fireEvent.pointerDown(ancho, { pointerId: 1 });
      await fireEvent.pointerUp(ancho, { pointerId: 1 });
    }
    expect(onAct).toHaveBeenCalledWith(action("jugar", { card: { number: 1, suit: "espada" } }));
  });

  it("keeps the cantos in a panel that a swipe down opens and a move closes", async () => {
    const { onAct } = setup(makeView({ actions: [action("jugar"), ...cantos] }), mobile);
    expect(screen.queryByRole("button", { name: "Truco" })).toBeNull();
    expect(screen.getByTestId("cantos-tab").textContent).toContain("3");
    const table = screen.getByTestId("phone-table");
    await fireEvent.pointerDown(table, { pointerId: 1, clientX: 400, clientY: 200 });
    await fireEvent.pointerUp(table, { pointerId: 1, clientX: 405, clientY: 320 });
    const sheet = screen.getByTestId("cantos-sheet");
    expect(shown(sheet)).toBe(true);
    await fireEvent.click(within(sheet).getByRole("button", { name: "Truco" }));
    expect(onAct).toHaveBeenCalledWith(action("truco"));
    expect(shown(sheet)).toBe(false);
    // The tab opens it too, and a swipe up closes it: the same panel, never rebuilt.
    await fireEvent.click(screen.getByTestId("cantos-tab"));
    expect(screen.getByTestId("cantos-sheet")).toBe(sheet);
    expect(shown(sheet)).toBe(true);
    await fireEvent.pointerDown(sheet, { pointerId: 2, clientX: 100, clientY: 300 });
    await fireEvent.pointerUp(sheet, { pointerId: 2, clientX: 100, clientY: 150 });
    expect(shown(sheet)).toBe(false);
  });

  it("opens the menu under the top bar and closes it from the same button, a tap outside or Escape", async () => {
    setup(makeView(), mobile);
    const button = screen.getByRole("button", { name: "Menú" });
    await fireEvent.click(button);
    // The menu hangs from the bar (under the notch), and the bar stays above the backdrop.
    const menu = screen.getByTestId("phone-menu");
    expect(screen.getByTestId("phone-bar").contains(menu)).toBe(true);
    expect(shown(menu)).toBe(true);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    await fireEvent.click(button);
    expect(shown(menu)).toBe(false);
    await fireEvent.click(button);
    await fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(shown(menu)).toBe(false);
    await fireEvent.click(button);
    await fireEvent.keyDown(window, { code: "Escape" });
    expect(shown(menu)).toBe(false);
  });

  it("names the browser's own full screen in the phone's menu", async () => {
    setup(makeView(), mobile);
    await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
    // Arrived by a link, the browser is not in full screen: the row offers it, not leaving it.
    expect(screen.getByRole("menuitem", { name: "Pantalla completa" })).toBeTruthy();
  });

  it("opens the settings from the phone's menu and closes them with the × or a tap outside", async () => {
    setup(makeView(), mobile);
    await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
    await fireEvent.click(screen.getByRole("menuitem", { name: "Ajustes" }));
    let dialog = screen.getByRole("dialog", { name: "Ajustes" });
    await fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog", { name: "Ajustes" })).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
    await fireEvent.click(screen.getByRole("menuitem", { name: "Ajustes" }));
    dialog = screen.getByRole("dialog", { name: "Ajustes" });
    await fireEvent.click(dialog); // the dimmed backdrop around the panel
    expect(screen.queryByRole("dialog", { name: "Ajustes" })).toBeNull();
  });

  it("turns to another player with a sideways swipe", async () => {
    setup(makeView(), mobile);
    const table = screen.getByTestId("phone-table");
    const before = table.dataset.focus;
    await fireEvent.pointerDown(table, { pointerId: 1, clientX: 500, clientY: 300 });
    await fireEvent.pointerUp(table, { pointerId: 1, clientX: 380, clientY: 305 });
    expect(table.dataset.focus).not.toBe(before);
  });

  it("answers by swiping on the phone: up quiero, down no quiero, never from the edges", async () => {
    const actions = [action("quiero"), action("no_quiero"), action("retruco")];
    const { onAct } = setup(makeView({ actions }), mobile);
    // No buttons for them: the dock says how to swipe instead.
    expect(screen.queryByRole("button", { name: "Quiero" })).toBeNull();
    expect(shown(screen.getByTestId("answer-gestures"))).toBe(true);
    const table = screen.getByTestId("phone-table");
    // From the screen's edge: left to the system.
    await fireEvent.pointerDown(table, { pointerId: 1, clientX: 400, clientY: 760 });
    await fireEvent.pointerUp(table, { pointerId: 1, clientX: 400, clientY: 600 });
    expect(onAct).not.toHaveBeenCalled();
    await fireEvent.pointerDown(table, { pointerId: 2, clientX: 400, clientY: 400 });
    await fireEvent.pointerUp(table, { pointerId: 2, clientX: 400, clientY: 280 });
    expect(onAct).toHaveBeenLastCalledWith(action("quiero"));
    await fireEvent.pointerDown(table, { pointerId: 3, clientX: 400, clientY: 280 });
    await fireEvent.pointerUp(table, { pointerId: 3, clientX: 400, clientY: 400 });
    expect(onAct).toHaveBeenLastCalledWith(action("no_quiero"));
  });

  it("shows a raise on a double tap, sung with a swipe up or put away with a swipe down", async () => {
    const actions = [action("quiero"), action("no_quiero"), action("retruco"), action("envido")];
    const { onAct } = setup(makeView({ actions }), mobile);
    const table = screen.getByTestId("phone-table");
    const tap = async (id: number) => {
      await fireEvent.pointerDown(table, { pointerId: id, clientX: 400, clientY: 300 });
      await fireEvent.pointerUp(table, { pointerId: id, clientX: 401, clientY: 301 });
    };
    await tap(1);
    await tap(2);
    expect(screen.getByTestId("raise").textContent).toMatch(/retruco/i);
    await tap(3);
    await tap(4);
    expect(screen.getByTestId("raise").textContent).toContain("Envido");
    // After the highest, back to the first.
    await tap(5);
    await tap(6);
    expect(screen.getByTestId("raise").textContent).toMatch(/retruco/i);
    // Down puts it away without answering; then up is quiero again.
    await fireEvent.pointerDown(table, { pointerId: 7, clientX: 400, clientY: 280 });
    await fireEvent.pointerUp(table, { pointerId: 7, clientX: 400, clientY: 400 });
    expect(shown(screen.getByTestId("raise"))).toBe(false);
    expect(onAct).not.toHaveBeenCalled();
    await tap(8);
    await tap(9);
    await fireEvent.pointerDown(table, { pointerId: 10, clientX: 400, clientY: 400 });
    await fireEvent.pointerUp(table, { pointerId: 10, clientX: 400, clientY: 280 });
    expect(onAct).toHaveBeenCalledWith(action("retruco"));
  });

  it("makes a seña from the wheel on the viewer's own face, as long as it is held", async () => {
    vi.useFakeTimers();
    const { onSena } = setup(makeView({ mode: "interactive" }), mobile);
    const trigger = screen.getByTestId("sena-trigger");
    // The wheel opens on the face (kept inside the screen); up and right is the nose.
    await fireEvent.pointerDown(trigger, { pointerId: 1, clientX: 140, clientY: 140 });
    expect(screen.getByTestId("sena-wheel")).toBeTruthy();
    await fireEvent.pointerMove(trigger, { pointerId: 1, clientX: 200, clientY: 80 });
    vi.advanceTimersByTime(800);
    await fireEvent.pointerUp(trigger, { pointerId: 1, clientX: 200, clientY: 80 });
    expect(onSena).toHaveBeenCalledWith("sena_12", "nariz", 800);
    expect(screen.queryByTestId("sena-wheel")).toBeNull();
    // Let go in the middle: nothing is sent.
    await fireEvent.pointerDown(trigger, { pointerId: 1, clientX: 140, clientY: 140 });
    await fireEvent.pointerUp(trigger, { pointerId: 1, clientX: 142, clientY: 141 });
    expect(onSena).toHaveBeenCalledTimes(1);
  });

  it("shows every move as a button when the desktop player is mouse first", async () => {
    updateProfile({ controls: "mouse" });
    const { onAct } = setup(makeView({ mode: "interactive", actions: cantos }));
    expect(screen.getByTestId("actions").dataset.layout).toBe("open");
    await fireEvent.click(screen.getByRole("button", { name: "Truco" }));
    expect(onAct).toHaveBeenCalledWith(action("truco"));
    expect(screen.getByTestId("sena-trigger")).toBeTruthy();
  });
});

describe("GameTable in Modo Fiesta", () => {
  const card = (number: number, suit: string, effect: string | null = null) => ({
    number,
    suit,
    effect,
    shown_as: null,
  });
  const party = (extra: Partial<NonNullable<GameView["party"]>> = {}): GameView["party"] => ({
    intensity: "normal",
    slots: 5,
    revealed: [{ id: "robo", team: 0, at: 10 }],
    next_at: 20,
    charges: [["robo", "escudo"], ["espia"]],
    stage: null,
    permanents: [],
    effects: [],
    uses: [],
    face_up: {},
    peeks: [],
    reaction: null,
    flor: null,
    challenges: [],
    falsas: [0, 0],
    tricked: false,
    ...extra,
  });
  const robo = (target: number, c: ReturnType<typeof card>) =>
    action("usar_poder", { power: "robo", target, card: c });

  it("shows the deck: revealed markers and the slots still face down", () => {
    setup(makeView({ party: party() }));
    const hud = screen.getByTestId("party-hud");
    expect(within(hud).getAllByTestId("party-revealed")).toHaveLength(1);
    expect(within(hud).getAllByRole("img", { name: "Robo" })[0].dataset.scope).toBe("jugador");
    expect(within(hud).getAllByRole("img", { name: "Escudo" })[0].dataset.scope).toBe("equipo");
    expect(within(hud).getByText("Próximo a los 20")).toBeTruthy();
  });

  it("shows two modifiers revealed by the same mano (one total crossed two marks)", () => {
    // A mano worth 12 took the combined score from 28 to 40: Robo and Rebobinar both at 40.
    const revealed = [
      { id: "robo", team: 1, at: 40 },
      { id: "rebobinar", team: 1, at: 40 },
    ];
    setup(makeView({ party: party({ revealed, next_at: 50 }) }));
    const hud = screen.getByTestId("party-hud");
    expect(within(hud).getAllByTestId("party-revealed")).toHaveLength(2);
  });

  it("stacks cards that look alike (two cartas ocultas face down)", () => {
    const down = { number: 0, suit: "", effect: null, shown_as: null };
    const seats = makeView().seats.map((s) => (s.seat === 3 ? { ...s, played: [down, down] } : s));
    setup(makeView({ party: party(), seats }));
    expect(screen.getByTestId("stack-3").querySelectorAll(".played")).toHaveLength(2);
  });

  it("keeps powers off the cantos and asks only what the power needs", async () => {
    const mine = [card(1, "espada"), card(4, "oro")];
    const actions = [
      action("jugar", { card: mine[0] }),
      ...[1, 3].flatMap((target) => mine.map((c) => robo(target, c))),
    ];
    const { onAct } = setup(makeView({ party: party(), my_cards: mine, actions }));
    expect(screen.queryByText("Usar poder")).toBeNull();
    // Escudo is passive: never pressed, only offered.
    expect((screen.getByTestId("power-escudo") as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.click(screen.getByTestId("power-robo"));
    const picker = screen.getByTestId("power-picker");
    expect(within(picker).getByText("¿A quién?")).toBeTruthy();
    await fireEvent.click(within(picker).getAllByRole("button")[1]); // seat 3
    expect(within(screen.getByTestId("power-picker")).getByText("¿Qué carta?")).toBeTruthy();
    await fireEvent.click(
      within(screen.getByTestId("power-picker")).getByRole("button", { name: "4 de oros" }),
    );
    expect(onAct).toHaveBeenCalledWith(robo(3, mine[1]));
    expect(screen.queryByTestId("power-picker")).toBeNull();
  });

  it("asks this seat to answer a power aimed at its team", async () => {
    const actions = [
      action("usar_poder", { power: "escudo" }),
      action("usar_poder", { power: "pasar" }),
    ];
    const { onAct } = setup(
      makeView({ party: party({ reaction: { seat: 0, power: "escudo" } }), actions }),
    );
    const dialog = screen.getByTestId("party-reaction");
    await fireEvent.click(within(dialog).getByRole("button", { name: "Escudo" }));
    expect(onAct).toHaveBeenCalledWith(actions[0]);
  });

  it("draws smoke around the cards a power touched, and a carta oculta face down", () => {
    const view = makeView({
      party: party(),
      my_cards: [card(1, "espada", "robo"), card(4, "oro")],
    });
    view.seats[1].played = [{ number: 0, suit: "", effect: "oculta", shown_as: null }];
    setup(view);
    const hand = screen.getByTestId("my-hand");
    expect(hand.querySelectorAll("[data-effect='robo']")).toHaveLength(1);
    const stack = screen.getByTestId("stack-1");
    expect(stack.querySelector("[data-effect='oculta'] img")?.getAttribute("alt")).toBe("Dorso");
  });
});
