import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameAction, GameView } from "$lib/api/client";
import type { Beat } from "$lib/animation";
import { avatarSrc, CHARACTERS, characterFor } from "$lib/avatar/avatar";
import { SIGNAL_PRESS_MS, SIGNAL_TAP_MS } from "$lib/controls";
import { updateProfile } from "$lib/profile.svelte";
import { appScreen } from "$lib/screen.svelte";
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
  signal: null,
  ...extra,
});

function makeView(overrides: Partial<GameView> = {}): GameView {
  return {
    id: "g",
    game: "truco",
    mode: "strict",
    format: "rulebook",
    version: 1,
    server_ms: Date.now(),
    started: true,
    seats: Array.from({ length: 6 }, (_, i) => ({
      seat: i,
      team: i % 2,
      number: 1,
      name: `P${i}`,
      character: CHARACTERS[i],
      marker: i === 1 ? ("anchor" as const) : null,
      kind: i === 0 ? "human" : "bot",
      joined: true,
      online: true,
      forfeit_at: null,
      in_play: true,
      active: true,
      cards_left: 3,
      shown: [],
      played: [],
    })),
    team_names: ["Los Pumas", "Los Teros"],
    score: [3, 7],
    target: 30,
    lower_half_max: 15,
    hand_number: 2,
    hand_kind: "full_table",
    dealer: 5,
    opener: 0,
    last: 5,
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
    flor: null,
    rules: { flor: false, falta: "rulebook", early_fold: 1, pica_pica: "sum", own_points: [] },
    declarations: {},
    ended: null,
    deal_at: null,
    lobby_until: null,
    last_seats: [null, null],
    stats: [],
    player_stats: [],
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
        tallies: null,
        source: null,
        hand_kind: null,
        target: null,
        team: null,
        words: null,
      },
    ],
    signals: [],
    looks: [],
    me: 0,
    my_tally: null,
    my_cards: [
      { number: 1, suit: "sword" },
      { number: 4, suit: "coin" },
    ],
    actions: [
      action("play", { card: { number: 1, suit: "sword" } }),
      action("quiero"),
      action("no_quiero"),
    ],
    signals_seen: [],
    step: 0,
    steps: [],
    base: null,
    ...overrides,
  };
}

function setup(view: GameView, extra = {}) {
  const onAct = vi.fn();
  const onSignal = vi.fn();
  const { rerender } = render(GameTable, { view, viewer: 0, onAct, onSignal, ...extra });
  return { onAct, onSignal, rerender };
}

afterEach(() => vi.useRealTimers());

describe("GameTable", () => {
  it("keeps the mascots' floor under the controls, and lets a tap through to it", () => {
    setup(makeView(), { layout: "desktop" });
    const floor = screen.getByTestId("mascots");
    expect(screen.getByTestId("board").contains(floor)).toBe(true);
    expect(document.querySelector(".rail")!.classList.contains("hit")).toBe(false);
  });

  it("has none on a phone, where the felt fills the screen", () => {
    setup(makeView(), { layout: "mobile" });
    expect(screen.queryByTestId("mascots")).toBeNull();
  });

  it.each(["desktop", "mobile"] as const)(
    "dims whoever isn't in the duel de pica-pica, and nobody in a full table (%s)",
    async (layout) => {
      const { rerender } = setup(makeView({ hand_kind: "pica_pica", duel: [1, 4] }), { layout });
      const sides = (part: string) =>
        [0, 1, 2, 3, 4, 5].map((s) => screen.getByTestId(`${part}-${s}`).dataset.duel);
      const first = ["out", "in", "out", "out", "in", "out"];
      expect(sides("badge")).toEqual(first);
      expect(sides("stack")).toEqual(first);
      await rerender({ view: makeView({ hand_kind: "pica_pica", duel: [0, 3] }) });
      expect(sides("badge")).toEqual(["in", "out", "out", "in", "out", "out"]);
      await rerender({ view: makeView() });
      expect(sides("badge")).toEqual(Array(6).fill(undefined));
    },
  );

  it("shows a bot's marker on top of its picture, and none on the others", () => {
    setup(makeView());
    const markers = screen.getAllByTestId("marker");
    expect(markers.map((m) => m.dataset.marker)).toEqual(["anchor"]);
    expect(markers[0].getAttribute("alt")).toBe("Ancla");
  });

  it.each(["desktop", "mobile"] as const)(
    "goes round a whole team both ways with the arrows beside the hand (%s)",
    async (layout) => {
      const onMate = vi.fn();
      const mates = [0, 2, 4];
      const { rerender } = setup(makeView(), { layout, mates, onMate });
      const arrow = (side: string) => screen.getByTestId(`${side}-mate`);
      const amber = () =>
        ["previous", "next"].filter((side) => arrow(side).className.includes("amber"));
      const press = async (side: string) => {
        await fireEvent.click(arrow(side));
        return onMate.mock.lastCall![0];
      };
      expect(screen.getByTestId("my-hand").contains(arrow("next"))).toBe(true);
      expect(amber()).toEqual([]); // the move is with this hand
      expect([await press("next"), await press("previous")]).toEqual([2, 4]);
      await rerender({ view: makeView({ me: 4 }), viewer: 4 }); // seat 0 has the move
      expect(amber()).toEqual(["next"]);
      expect([await press("next"), await press("previous")]).toEqual([0, 2]);
      await rerender({ view: makeView({ me: 2 }), viewer: 2 });
      expect(amber()).toEqual(["previous"]);
    },
  );

  it("has no arrows in a duel, and keeps their room", async () => {
    const { rerender } = setup(makeView({ duel: [0, 3] }), { mates: [0, 2, 4] });
    const hidden = () =>
      ["previous", "next"].map((side) =>
        screen.getByTestId(`${side}-mate`).hasAttribute("data-off"),
      );
    expect(hidden()).toEqual([true, true]);
    await rerender({ view: makeView() });
    expect(hidden()).toEqual([false, false]);
  });

  it("darkens a whole team's hand unless it is the one due to play", async () => {
    const { rerender } = setup(makeView(), { mates: [0, 2, 4] });
    const lights = () =>
      screen.getAllByTestId("hand-card").map((c) => c.className.match(/brightness-\d+/)?.[0]);
    expect(lights()).toEqual([undefined, undefined]); // bright, the card it can't play too
    await rerender({ view: makeView({ me: 2, actions: [] }), viewer: 2 });
    expect(lights()).toEqual(["brightness-50", "brightness-50"]);
    await rerender({ view: makeView(), viewer: 0, mates: [] }); // playing for oneself
    expect(lights()).toEqual([undefined, "brightness-75"]);
  });

  it.each(["desktop", "mobile"] as const)(
    "keeps the table still for a whole team, whoever of them has the move (%s)",
    async (layout) => {
      const mates = [0, 2, 4];
      const onLook = vi.fn();
      const { rerender } = setup(makeView(), { layout, mates, onLook });
      const table = () => ({
        seats: screen.getAllByTestId(/^seat-\d$/).map((el) => el.dataset.testid),
        pan:
          layout === "desktop" && screen.getByTestId("play-area").style.getPropertyValue("--pan"),
        // The rivals' faces: none grows or stands out as the player turns.
        rivals: [1, 3, 5].map((s) => {
          const badge = screen.getByTestId(`badge-${s}`);
          return [badge.dataset.look, badge.querySelector("img[data-variant]")?.className];
        }),
      });
      const before = table();
      if (layout === "desktop") expect(before.pan).toBe("0");
      for (const me of [2, 4]) {
        await rerender({ view: makeView({ me, to_act: me }), viewer: me });
        expect(table()).toEqual(before);
        expect(screen.getByTestId(`badge-${me}`).dataset.look).toBe("focus");
        expect(onLook).toHaveBeenLastCalledWith(5 - me); // still face to face, for the signals
      }
      expect(screen.getByTestId("badge-0").dataset.look).toBe("dim");
      // The mate across faces the near row: turning goes along it, with the table still.
      await fireEvent.keyDown(window, { key: "ArrowLeft", code: "ArrowLeft" });
      expect(onLook).toHaveBeenLastCalledWith(0);
      expect(table()).toEqual(before);
    },
  );

  it("calls every player by their name, the viewer too", () => {
    setup(makeView());
    expect(within(screen.getByTestId("badge-0")).getByText("P0")).toBeTruthy();
    expect(shownText("Vos")).toEqual([]);
  });

  it("has no arrow when partners play for themselves", () => {
    setup(makeView());
    expect(screen.queryByTestId("next-mate")).toBeNull();
  });

  it("plays a card that is legal and disables the others", async () => {
    const { onAct } = setup(makeView());
    const ancho = screen.getByRole("button", { name: "1 de espadas" }) as HTMLButtonElement;
    const four = screen.getByRole("button", { name: "4 de oros" }) as HTMLButtonElement;
    expect(four.disabled).toBe(true);
    await fireEvent.click(ancho);
    expect(onAct).toHaveBeenCalledWith(action("play", { card: { number: 1, suit: "sword" } }));
  });

  it("answers with the call buttons", async () => {
    const { onAct } = setup(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "No quiero" }));
    expect(onAct).toHaveBeenCalledWith(action("no_quiero"));
  });

  it("makes a move at the first click, with no hold to confirm", async () => {
    const { onAct } = setup(makeView());
    await fireEvent.click(screen.getByTestId("slot-call"));
    expect(onAct).toHaveBeenCalledTimes(1);
    expect(onAct).toHaveBeenCalledWith(action("quiero"));
  });

  it("keeps every slot of the panel in place, greyed out when it has nothing legal", async () => {
    const { onAct } = setup(makeView({ truco_level: 1 }));
    // A truco waits for an answer: no quiero, quiero and the raise slot (empty here).
    expect(screen.getByTestId("slot-fold").textContent).toContain("No quiero");
    const raise = screen.getByTestId("slot-raise") as HTMLButtonElement;
    expect(raise.disabled).toBe(true);
    // Still there and named (the next truco), not hidden: a call not allowed now.
    expect(raise.className).not.toContain("invisible");
    expect(raise.getAttribute("aria-hidden")).toBeNull();
    expect(raise.textContent?.trim()).toBe("Retruco"); // "Quiero retruco" doesn't fit
    const envido = screen.getByTestId("slot-envido-0") as HTMLButtonElement;
    expect(envido.disabled).toBe(true);
    expect(envido.textContent).toContain("Envido");
    expect(envido.querySelector("kbd")).toBeNull(); // no key on a move that can't be made
    await fireEvent.click(raise);
    expect(onAct).not.toHaveBeenCalled();
  });

  it("greys out the whole panel while it is not the viewer's move", () => {
    setup(makeView({ to_act: 1, actions: [] }));
    for (const id of ["slot-envido-0", "slot-envido-1", "slot-envido-2", "slot-call"]) {
      const slot = screen.getByTestId(id) as HTMLButtonElement;
      expect(slot.disabled).toBe(true);
      expect(slot.textContent?.trim()).not.toBe("");
    }
    // The fold slot holds the deck, the raise slot the truco.
    expect((screen.getByTestId("slot-fold") as HTMLButtonElement).title).toBe("Me voy al mazo");
    expect(screen.getByTestId("slot-raise").textContent).toContain("Truco");
  });

  it("plays a card at the first press, or dragged onto the felt", async () => {
    const { onAct } = setup(makeView());
    const ancho = screen.getByRole("button", { name: "1 de espadas" });
    const played = action("play", { card: { number: 1, suit: "sword" } });
    await fireEvent.pointerDown(ancho, { pointerId: 1, clientX: 100, clientY: 500 });
    await fireEvent.pointerUp(ancho, { pointerId: 1, clientX: 100, clientY: 500 });
    expect(onAct).toHaveBeenCalledWith(played);
    // Dragged a little and let go over the hand: it goes back.
    await fireEvent.pointerDown(ancho, { pointerId: 2, clientX: 100, clientY: 500 });
    await fireEvent.pointerMove(ancho, { pointerId: 2, clientX: 110, clientY: 470 });
    await fireEvent.pointerUp(ancho, { pointerId: 2, clientX: 110, clientY: 470 });
    expect(onAct).toHaveBeenCalledTimes(1);
    // Dragged up onto the felt: played on letting go.
    await fireEvent.pointerDown(ancho, { pointerId: 3, clientX: 100, clientY: 500 });
    await fireEvent.pointerMove(ancho, { pointerId: 3, clientX: 120, clientY: 250 });
    await fireEvent.pointerUp(ancho, { pointerId: 3, clientX: 120, clientY: 250 });
    expect(onAct).toHaveBeenCalledTimes(2);
  });

  it("declares the real tally in one click, other numbers behind a toggle", async () => {
    const declarations = [27, 31].map((n) => action("declare", { number: n }));
    const view = makeView({ my_tally: 27, actions: [...declarations, action("son_buenas")] });
    const { onAct } = setup(view);
    expect(screen.getByRole("button", { name: "Son buenas" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "31" })).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Otro número" }));
    await fireEvent.click(screen.getByRole("button", { name: "31" }));
    expect(onAct).toHaveBeenCalledWith(action("declare", { number: 31 }));
    await fireEvent.click(screen.getByRole("button", { name: "Declarar 27" }));
    expect(onAct).toHaveBeenLastCalledWith(action("declare", { number: 27 }));
  });

  it("shows every number when the tally is unknown", async () => {
    const view = makeView({ actions: [action("declare", { number: 31 })] });
    const { onAct } = setup(view);
    await fireEvent.click(screen.getByRole("button", { name: "31" }));
    expect(onAct).toHaveBeenCalledWith(action("declare", { number: 31 }));
  });

  it("shuffles and counts down to the next hand, with nothing to cut", () => {
    const view = makeView({ can_deal: true, actions: [], to_act: null });
    setup(view, { nextDeal: { endsAt: Date.now() + 2500 } });
    expect(screen.getByTestId("deck-deck").dataset.state).toBe("shuffling");
    expect(screen.getByTestId("next-deal").textContent).toMatch(/3 s/);
    expect(screen.queryByRole("button", { name: /Cortar/ })).toBeNull();
  });

  it("shows the score and the result", () => {
    setup(makeView({ result: { kind: "on_points", winner: 1 }, score: [22, 30] }));
    expect(screen.getByTestId("score-1").textContent).toBe("30");
    expect(screen.getByRole("status").textContent).toContain("Ganaron Los Teros");
  });

  it("sends a signal held on the keyboard in interactive mode", async () => {
    vi.useFakeTimers();
    const { onSignal } = setup(makeView({ mode: "interactive" }));
    await fireEvent.keyDown(window, { code: "Digit8" });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS + 700);
    await fireEvent.keyUp(window, { code: "Digit8" });
    // Timed from when it started, once held for its press.
    expect(onSignal).toHaveBeenCalledWith("signal_12", "nose", 700);
  });

  it("makes no timed signal between hands, nor once out of the hand (8.1)", async () => {
    vi.useFakeTimers();
    const out = makeView().seats.map((s) => ({ ...s, active: s.seat !== 0 }));
    for (const over of [{ phase: null }, { seats: out }]) {
      const { onSignal } = setup(makeView({ mode: "interactive", ...over }));
      await fireEvent.keyDown(window, { code: "Digit8" });
      vi.advanceTimersByTime(SIGNAL_PRESS_MS + 700);
      await fireEvent.keyUp(window, { code: "Digit8" });
      expect(onSignal).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("makes no signal from a key brushed for less than its press", async () => {
    vi.useFakeTimers();
    const { onSignal } = setup(makeView({ mode: "interactive" }));
    await fireEvent.keyDown(window, { code: "Digit8" });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS - 50);
    await fireEvent.keyUp(window, { code: "Digit8" });
    vi.advanceTimersByTime(1000);
    expect(onSignal).not.toHaveBeenCalled();
  });

  it("makes a signal from the bar of faces, held like its key", async () => {
    vi.useFakeTimers();
    const { onSignal } = setup(makeView({ mode: "interactive" }));
    const slot = screen.getByTestId("signal-slot-signal_01");
    await fireEvent.pointerDown(slot, { pointerId: 1 });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS);
    await tick();
    expect(slot.dataset.state).toBe("live");
    vi.advanceTimersByTime(400);
    await fireEvent.pointerUp(slot, { pointerId: 1 });
    expect(onSignal).toHaveBeenCalledWith("signal_01", "eyebrows", 400);
  });

  it("makes a strict-mode signal of the turn as a move, from its key", async () => {
    vi.useFakeTimers();
    const signal = action("signal", { signal: "signal_01" });
    const { onAct, onSignal } = setup(makeView({ actions: [...makeView().actions, signal] }));
    expect((screen.getByTestId("signal-slot-signal_02") as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.keyDown(window, { code: "Digit1" });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS + 300);
    await fireEvent.keyUp(window, { code: "Digit1" });
    expect(onAct).toHaveBeenCalledWith(signal);
    expect(onSignal).not.toHaveBeenCalled();
  });

  it("ignores signal keys in strict mode", async () => {
    const { onSignal } = setup(makeView());
    await fireEvent.keyDown(window, { code: "Digit1" });
    await fireEvent.keyUp(window, { code: "Digit1" });
    expect(onSignal).not.toHaveBeenCalled();
  });

  it("shows the viewer's signal on their face while its key is held, not the server's copy", async () => {
    vi.useFakeTimers();
    const now = Date.now();
    const signal = (seat: number) => ({
      seat,
      signal: "signal_12" as const,
      spot: "nose" as const,
      target: null,
      start_ms: now - 100,
      duration_ms: 5000,
    });
    const { onSignal } = setup(
      makeView({ mode: "interactive", server_ms: now, signals: [signal(0), signal(2)] }),
    );
    const avatar = (seat: number) =>
      screen.getByTestId(`seat-${seat}`).querySelector("img[data-variant]")?.getAttribute("src");
    // The server's copy of the viewer's own signal is not replayed; a teammate beside is unseen.
    expect(avatar(0)).toBe(avatarSrc(characterFor(0)));
    expect(avatar(2)).toBe(avatarSrc(characterFor(2)));

    await fireEvent.keyDown(window, { code: "Digit8" });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS);
    await tick();
    expect(avatar(0)).toBe(avatarSrc(characterFor(0), "signal_12"));
    expect(onSignal).not.toHaveBeenCalled();
    await fireEvent.keyUp(window, { code: "Digit8" });
    expect(avatar(0)).toBe(avatarSrc(characterFor(0)));
    expect(onSignal).toHaveBeenCalledOnce();
  });

  it("drops a held signal when the window loses focus, without sending it", async () => {
    vi.useFakeTimers();
    const { onSignal } = setup(makeView({ mode: "interactive" }));
    const avatar = () =>
      screen.getByTestId("seat-0").querySelector("img[data-variant]")?.getAttribute("src");
    await fireEvent.keyDown(window, { code: "Digit8" });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS);
    await tick();
    expect(avatar()).toBe(avatarSrc(characterFor(0), "signal_12"));
    await fireEvent.blur(window);
    expect(avatar()).toBe(avatarSrc(characterFor(0)));
    await fireEvent.keyUp(window, { code: "Digit8" });
    expect(onSignal).not.toHaveBeenCalled();
  });

  it("only shows the signal of the player across in focus, and pans with the arrows", async () => {
    const now = Date.now();
    const signal = (seat: number) => ({
      seat,
      signal: "signal_02" as const,
      spot: "right_eye" as const,
      target: null,
      start_ms: now - 100,
      duration_ms: 5000,
    });
    // The viewer (seat 0) sits on side 0; across, from left to right: 5, 4, 3.
    const onLook = vi.fn();
    setup(makeView({ mode: "interactive", server_ms: now, signals: [signal(3), signal(5)] }), {
      onLook,
    });
    const avatar = (seat: number) =>
      screen.getByTestId(`seat-${seat}`).querySelector("img[data-variant]")?.getAttribute("src");
    expect(onLook).toHaveBeenLastCalledWith(4); // the partner across first
    await fireEvent.keyDown(window, { key: "ArrowLeft", code: "ArrowLeft" });
    expect(onLook).toHaveBeenLastCalledWith(5);
    expect(avatar(5)).toBe(avatarSrc(characterFor(5), "signal_02"));
    expect(avatar(3)).toBe(avatarSrc(characterFor(3))); // not looking at 3 yet

    await fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight" });
    await fireEvent.keyDown(window, { key: "ArrowRight", code: "ArrowRight" });
    expect(onLook).toHaveBeenLastCalledWith(3);
    expect(avatar(3)).toBe(avatarSrc(characterFor(3), "signal_02"));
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
    // The partner across, whom the table starts on, isn't known to look anywhere.
    expect(gaze()).toBeNull();
    await fireEvent.keyDown(window, { key: "ArrowLeft", code: "ArrowLeft" });
    expect(within(screen.getByTestId("seat-5")).getByTestId("gaze")).toBeTruthy();
    expect(gaze()?.dataset.target).toBe("0");
    expect(gaze()?.getAttribute("aria-label")).toBe("P5 mira a P0");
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
              { number: 7, suit: "coin" },
              { number: 3, suit: "cup" },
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
    // The crash of 2026-11-08: keys built as i + number + suit made both "3club".
    const seats = makeView().seats.map((s) =>
      s.seat === 4
        ? {
            ...s,
            played: [
              { number: 3, suit: "club" },
              { number: 2, suit: "club" },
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

  it("says a call out loud and blocks moves while beats play", () => {
    setup(makeView(), {
      busy: true,
      beat: { id: 1, seat: 3, kind: "truco", ms: 1500, think: 850 },
    });
    // by the speaker only: no banner across the table
    expect(shownText("¡Truco!")).toHaveLength(1);
    expect(screen.queryByLabelText("pensando")).toBeNull(); // done thinking
    expect(screen.getByTestId("prompt").textContent).toContain("Juega P3");
    // Every call stays in its place, greyed out, until the table catches up.
    expect(screen.getByRole("button", { name: "Quiero" }).hasAttribute("disabled")).toBe(true);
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
        tallies: { 0: 25, 1: null, 2: null, 3: 30 },
      },
    });
    const beat = { id: 9, seat: 3, kind: "envido_resolved", ms: 2800, think: 0 } as Beat;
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
        opener: 0,
        dealer: 1,
        last: 1,
        last_seats: [0, 1],
      }),
    );
    expect(screen.getByTestId("seat-0")).toBeTruthy();
    expect(screen.getByTestId("seat-1")).toBeTruthy();
    expect(screen.queryByTestId("seat-2")).toBeNull();
    expect(screen.getByTestId("scene").querySelector('[data-focus="1"]')).toBeTruthy();
    // Turning is done on the players themselves (or the keys): no arrow buttons.
    expect(screen.queryByRole("button", { name: /Mirar a la/ })).toBeNull();
  });

  it("sweeps the last hand's cards back to the deck as a new hand is dealt", () => {
    setup(makeView(), {
      busy: true,
      swept: [2, 4],
      beat: { id: 8, seat: null, kind: "deal", number: 2, ms: 2400, think: 0 },
    });
    expect(screen.getAllByTestId("sweep")).toHaveLength(2);
  });

  it("flies the card being played onto its stack", () => {
    const seats = makeView().seats.map((s) =>
      s.seat === 2 ? { ...s, played: [{ number: 12, suit: "club" }] } : s,
    );
    setup(makeView({ seats }), {
      beat: {
        id: 2,
        seat: 2,
        kind: "play",
        card: { number: 12, suit: "club" },
        ms: 700,
        think: 0,
      },
    });
    expect(screen.getByTestId("stack-2").querySelector(".fly")).not.toBeNull();
    expect(screen.getByTestId("stack-4").querySelector(".fly")).toBeNull();
  });

  it("tells the player what to do and how the hand stands", () => {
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
    expect(hint.textContent).toContain("P1: Truco. ¿Querés?"); // short and direct
    // The scoreboard marks how the truco and the envido stand, and the rounds won.
    expect(screen.getByTestId("marker-truco").dataset.state).toBe("sung");
    expect(screen.getByTestId("marker-envido").dataset.state).toBe("sung");
    const teros = screen.getByRole("group", { name: "Los Teros" });
    expect(teros.querySelectorAll('[data-round="won"]')).toHaveLength(1);
    // the answers in their slots: no quiero as the fold, quiero as the call
    expect(screen.getByTestId("slot-fold").textContent).toContain("No quiero");
    expect(screen.getByTestId("slot-call").textContent).toContain("Quiero");
  });

  it("sends the cards of a player who folds onto it", () => {
    setup(makeView(), {
      busy: true,
      beat: { id: 3, seat: 4, kind: "fold", ms: 1500, think: 850 },
    });
    expect(screen.getAllByTestId("to-deck")).toHaveLength(3);
    expect(screen.getAllByText("Me voy al mazo").length).toBeGreaterThan(0);
  });

  it("lights up the card that won the round, with no banner", () => {
    const seats = makeView().seats.map((s) =>
      s.seat === 5 ? { ...s, played: [{ number: 1, suit: "sword" }] } : s,
    );
    setup(makeView({ seats }), {
      busy: true,
      beat: { id: 4, seat: 5, kind: "round", number: 1, ms: 1600, think: 0 },
    });
    expect(screen.queryByText("Ronda 1: gana P5")).toBeNull();
    expect(screen.getByTestId("stack-5").querySelector(".winner")).not.toBeNull();
  });
});

describe("GameTable, more", () => {
  it("marks no played card while the round is open: reading who is ahead is the player's job", () => {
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
    setup(withCards([played(0, 4, "cup"), played(1, 7, "coin"), played(2, 3, "club")]));
    const marks = (seat: number) => {
      const card = screen.getByTestId(`stack-${seat}`).querySelector(".played");
      return [card?.className, card?.textContent];
    };
    expect(marks(0)[0]).toContain("played");
    expect(marks(1)).toEqual(marks(0)); // the 7 of coins is ahead, and looks like the others
    expect(marks(2)).toEqual(marks(0));
  });

  it("never lights a face for the move it makes: only for the turn", async () => {
    const view = makeView({ to_act: 1 });
    const { rerender } = render(GameTable, { view, viewer: 0, busy: true, onAct: vi.fn() });
    const ring = () => screen.getByTestId("badge-1").querySelector("button")!.className;
    const still = ring();
    const beat = { id: 5, seat: 1, kind: "play", ms: 900, think: 0 } as Beat;
    await rerender({ view, viewer: 0, busy: true, beat, onAct: vi.fn() });
    expect(ring()).toBe(still);
    await rerender({ view, viewer: 0, busy: false, beat: null, onAct: vi.fn() });
    expect(ring()).toContain("turn");
  });

  it("marks hand and a pie per team, the viewer's lighter", () => {
    setup(makeView({ opener: 0, last: 5, last_seats: [4, 5] }));
    expect(within(screen.getByTestId("badge-0")).getByTestId("role-opener")).toBeTruthy();
    const last = (seat: number) =>
      within(screen.getByTestId(`badge-${seat}`)).getByTestId("role-last");
    expect(last(4).dataset.own).toBe("true"); // the viewer (seat 0) is on team 0
    expect(last(5).dataset.own).toBe("false");
  });

  it("plays and sings from the keyboard, at once", async () => {
    const { onAct } = setup(
      makeView({
        actions: [action("play", { card: { number: 4, suit: "coin" } }), action("truco")],
      }),
    );
    await fireEvent.keyDown(window, { code: "KeyD" }); // the second card in hand
    expect(onAct).toHaveBeenLastCalledWith(action("play", { card: { number: 4, suit: "coin" } }));
    await fireEvent.keyUp(window, { code: "KeyD" });
    await fireEvent.keyDown(window, { code: "KeyR" });
    expect(onAct).toHaveBeenLastCalledWith(action("truco"));
    expect(onAct).toHaveBeenCalledTimes(2);
  });

  it("keeps each card on its key after another one is played", async () => {
    const hand = [
      { number: 1, suit: "sword" },
      { number: 4, suit: "coin" },
      { number: 7, suit: "cup" },
    ];
    const play = (c: { number: number; suit: string }) => action("play", { card: c });
    const view = makeView({ phase: "playing", my_cards: hand, actions: hand.map(play) });
    const { onAct, rerender } = setup(view);
    const props = (v: GameView) => ({ view: v, viewer: 0, onAct, onSignal: vi.fn() });
    const keyOn = (name: string) =>
      screen.getByRole("button", { name }).getAttribute("aria-keyshortcuts");
    expect(keyOn("7 de copas")).toBe("F");
    // The 4 of coins (D) is played: the 7 of cups stays on F, nothing moves onto D.
    const left = [hand[0], hand[2]];
    await rerender(props({ ...view, my_cards: left, actions: left.map(play) }));
    expect(keyOn("1 de espadas")).toBe("S");
    expect(keyOn("7 de copas")).toBe("F");
    await fireEvent.keyDown(window, { code: "KeyD" });
    expect(onAct).not.toHaveBeenCalled();
    await fireEvent.keyDown(window, { code: "KeyF" });
    expect(onAct).toHaveBeenLastCalledWith(play(hand[2]));
  });
});

describe("GameTable, keys and help", () => {
  afterEach(() => updateProfile({ keys: "qwerty", customKeys: {}, keyHints: true }));

  it("follows the custom keys chosen in the settings", async () => {
    updateProfile({
      keys: "custom",
      customKeys: { quiero: "KeyJ", card1: "KeyK" },
    });
    const { onAct } = setup(makeView());
    await fireEvent.keyDown(window, { code: "KeyJ" });
    expect(onAct).toHaveBeenLastCalledWith(action("quiero"));
    await fireEvent.keyDown(window, { code: "KeyK" }); // the first card
    expect(onAct).toHaveBeenLastCalledWith(action("play", { card: { number: 1, suit: "sword" } }));
    expect(screen.getByRole("button", { name: "Quiero" }).getAttribute("aria-keyshortcuts")).toBe(
      "J",
    );
  });

  it("says the table's variants in how to play, and nothing at the rulebook's", async () => {
    setup(
      makeView({
        rules: {
          flor: true,
          falta: "leader",
          early_fold: 1,
          pica_pica: "difference",
          own_points: [],
        },
      }),
    );
    await fireEvent.click(screen.getByRole("button", { name: "Cómo jugar" }));
    const variants = screen.getByTestId("table-variants");
    expect(within(variants).getByText("Flor")).toBeTruthy();
    expect(within(variants).getByText("Lo que le falta al puntero")).toBeTruthy();
    cleanup();
    setup(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "Cómo jugar" }));
    expect(screen.queryByTestId("table-variants")).toBeNull();
  });

  it("opens how to play from the menu, on its own: the settings have no copy of it", async () => {
    setup(makeView());
    await fireEvent.click(screen.getByRole("button", { name: "Cómo jugar" }));
    const howto = screen.getByRole("dialog", { name: "Cómo jugar" });
    const signals = within(howto).getByTestId("howto-signals");
    expect(within(signals).getByText("Ancho de espadas")).toBeTruthy();
    expect(within(signals).getByText("Fruncir la nariz")).toBeTruthy();
    expect(within(howto).queryByRole("tab")).toBeNull();
    await fireEvent.keyDown(window, { code: "Escape" });
    await fireEvent.click(screen.getByRole("button", { name: "Ajustes" }));
    const settings = screen.getByRole("dialog", { name: "Ajustes" });
    expect(within(settings).queryByRole("tab", { name: "Cómo jugar" })).toBeNull();
    await fireEvent.click(within(settings).getByRole("tab", { name: "Controles" }));
    expect(screen.getByRole("radio", { name: /Cómoda/ }).getAttribute("aria-checked")).toBe("true");
  });

  it("fills the window in one layout, with no full-screen button of its own", async () => {
    setup(makeView());
    expect(screen.getByTestId("scene").dataset.layout).toBe("desktop");
    expect(screen.queryByRole("button", { name: /pantalla completa/i })).toBeNull();
  });

  it("shows or hides the keys on the cards, calls and signals with Tab", async () => {
    updateProfile({ keys: "custom", customKeys: { quiero: "KeyJ" } });
    setup(makeView());
    const quiero = () => screen.getByTestId("slot-call");
    const ancho = () => screen.getByRole("button", { name: "1 de espadas" });
    expect(quiero().querySelector("kbd")?.textContent).toBe("J");
    expect(ancho().querySelector("kbd")?.textContent).toBe("S");
    await fireEvent.keyDown(window, { code: "Tab" });
    expect(quiero().querySelector("kbd")).toBeNull();
    expect(ancho().querySelector("kbd")).toBeNull();
    // A toggle, kept in the profile: letting go of Tab changes nothing.
    await fireEvent.keyUp(window, { code: "Tab" });
    expect(quiero().querySelector("kbd")).toBeNull();
    await fireEvent.keyDown(window, { code: "Tab" });
    expect(quiero().querySelector("kbd")?.textContent).toBe("J");
  });

  it("hides the bar of signals with the key hints, its keys still making them", async () => {
    vi.useFakeTimers();
    const { onSignal } = setup(makeView({ mode: "interactive" }));
    const bar = () => screen.getByTestId("signal-bar-slot");
    expect(bar().hasAttribute("data-off")).toBe(false);
    await fireEvent.keyDown(window, { code: "Tab" });
    expect(bar().hasAttribute("data-off")).toBe(true);
    expect(bar().hasAttribute("inert")).toBe(true);
    await fireEvent.keyDown(window, { code: "Digit1" });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS + 300);
    await fireEvent.keyUp(window, { code: "Digit1" });
    expect(onSignal).toHaveBeenCalledWith("signal_01", "eyebrows", 300);
    await fireEvent.keyDown(window, { code: "Tab" });
    expect(bar().hasAttribute("data-off")).toBe(false);
  });

  it("keeps the players and cards in one play area, whatever the format", () => {
    setup(makeView());
    const area = screen.getByTestId("play-area");
    expect(screen.getByTestId("board").contains(area)).toBe(true);
    expect(area.querySelector('[data-testid="seat-0"]')).toBeTruthy();
    expect(area.querySelector(".stacks")).toBeTruthy();
  });

  it("keeps no room for the controls of a spectator, who has none", () => {
    setup(makeView({ me: null, my_cards: [], actions: [] }));
    expect(screen.getByTestId("scene").style.getPropertyValue("--hud-bottom")).toBe("0px");
  });

  it("lays the board under the controls, each in its own layer", () => {
    setup(makeView());
    const board = screen.getByTestId("board");
    const hud = screen.getByTestId("my-hand").closest(".layer-hud");
    // Siblings over the whole scene, the board first (under), the controls after it.
    expect(hud).toBeTruthy();
    expect(board.classList.contains("layer-board")).toBe(true);
    expect(board.parentElement).toBe(hud!.parentElement);
    expect(board.compareDocumentPosition(hud!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The board holds the players and the played cards; the controls none of them.
    expect(board.querySelector('[data-testid="seat-0"]')).toBeTruthy();
    expect(hud!.querySelector('[data-testid^="seat-"]')).toBeNull();
    expect(board.querySelector('[data-testid="actions"]')).toBeNull();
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

  it("says nothing when it is the viewer's turn to play: the hand is bright instead of dimmed", () => {
    setup(makeView({ phase: "playing" }));
    expect(shown(screen.getByTestId("prompt"))).toBe(false);
    expect(screen.getByRole("button", { name: "1 de espadas" }).className).toContain("playable");
  });

  it("shows no end-of-hand banner: the points go on the scoreboard", () => {
    setup(makeView(), {
      busy: true,
      beat: { id: 6, seat: null, kind: "hand_end", points: [0, 3], ms: 1600, think: 0 },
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
  const mobile = { layout: "mobile" };
  const calls = [action("truco"), action("envido"), action("fold")];

  it("lays the table out vertically, with the hand and the same panel of moves", () => {
    setup(makeView(), mobile);
    expect(screen.getByTestId("scene").dataset.layout).toBe("mobile");
    expect(screen.getByTestId("phone-score-1").textContent).toBe("7");
    expect(screen.getByTestId("slot-call").textContent).toContain("Quiero");
    expect(screen.getByTestId("my-cards")).toBeTruthy();
  });

  it("gives a spectator no hand and no moves, and no room for them", () => {
    setup(makeView({ me: null, my_cards: [], actions: [] }), mobile);
    expect(screen.getByTestId("my-hand").classList.contains("hidden")).toBe(true);
    expect(screen.getByTestId("actions").parentElement!.classList.contains("hidden")).toBe(true);
  });

  it("lays the board under the bars and the dock, each in its own layer", () => {
    setup(makeView(), mobile);
    const board = screen.getByTestId("board");
    const hud = screen.getByTestId("phone-bar").closest(".layer-hud");
    expect(hud).toBeTruthy();
    expect(board.parentElement).toBe(hud!.parentElement);
    expect(board.querySelector('[data-testid="phone-table"]')).toBeTruthy();
    expect(hud!.querySelector('[data-testid="actions"]')).toBeTruthy();
    expect(hud!.querySelector('[data-testid^="seat-"]')).toBeNull();
  });

  it("plays a card at a tap, and sings from the panel the same way", async () => {
    const { onAct } = setup(
      makeView({ actions: [action("play", { card: { number: 1, suit: "sword" } }), ...calls] }),
      mobile,
    );
    const ancho = screen.getByRole("button", { name: "1 de espadas" });
    await fireEvent.pointerDown(ancho, { pointerId: 1, clientX: 100, clientY: 600 });
    await fireEvent.pointerUp(ancho, { pointerId: 1, clientX: 100, clientY: 600 });
    expect(onAct).toHaveBeenCalledWith(action("play", { card: { number: 1, suit: "sword" } }));
    const truco = screen.getByTestId("slot-raise");
    expect(truco.textContent).toContain("Truco");
    await fireEvent.click(truco);
    expect(onAct).toHaveBeenLastCalledWith(action("truco"));
    // The deck is poker's fold, in the fold slot while nobody asks: an icon, named for readers.
    const fold = screen.getByTestId("slot-fold");
    expect(fold.getAttribute("aria-label")).toBe("Me voy al mazo");
    expect(fold.textContent?.trim()).toBe("");
  });

  it("keeps every part in place: hints and panels switch off instead of coming and going", async () => {
    setup(makeView({ phase: "playing", actions: [action("play")] }), mobile);
    // The prompt hides on the viewer's move, and the menu waits closed.
    expect(shown(screen.getByTestId("prompt"))).toBe(false);
    const menu = screen.getByRole("menu", { hidden: true });
    expect(shown(menu)).toBe(false);
    await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
    expect(screen.getByRole("menu")).toBe(menu);
    // An open panel closes with the backdrop; the same panel switches off.
    await fireEvent.click(screen.getAllByRole("button", { name: "Cerrar" })[0]);
    expect(shown(menu)).toBe(false);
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

  it("has no full-screen row where the browser has its own or none", async () => {
    setup(makeView(), mobile);
    await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
    expect(screen.queryByRole("menuitem", { name: /pantalla completa/i })).toBeNull();
    expect(screen.getByRole("menuitem", { name: "Cómo jugar" })).toBeTruthy();
  });

  it("goes full screen from the phone's menu on a touch screen that allows it", async () => {
    Object.assign(appScreen, { touch: true, supported: true, installed: false });
    const request = vi.fn(() => {
      Object.defineProperty(document, "fullscreenElement", {
        value: document.documentElement,
        configurable: true,
      });
      return Promise.resolve();
    });
    document.documentElement.requestFullscreen = request;
    try {
      setup(makeView(), mobile);
      await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
      await fireEvent.click(screen.getByRole("menuitem", { name: "Pantalla completa" }));
      expect(request).toHaveBeenCalled();
      await vi.waitFor(() => expect(appScreen.fullscreen).toBe(true));
      await fireEvent.click(screen.getByRole("button", { name: "Menú" }));
      expect(screen.getByRole("menuitem", { name: "Salir de pantalla completa" })).toBeTruthy();
    } finally {
      Object.assign(appScreen, { touch: false, supported: false, fullscreen: false });
      Object.defineProperty(document, "fullscreenElement", { value: null, configurable: true });
    }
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

  it("has the signals in a bubble apart from the moves, for whoever plays the whole team too", () => {
    const button = () => screen.queryByRole("button", { name: "Señas" });
    setup(makeView(), mobile);
    expect(button()).toBeTruthy();
    cleanup();
    setup(makeView(), { ...mobile, mates: [0, 2, 4] });
    expect(button()).toBeTruthy();
    expect(within(screen.getByTestId("actions")).queryByTestId("signal-button")).toBeNull();
  });

  it("makes the face of a signal one against one, at any time, and sends nothing", async () => {
    vi.useFakeTimers();
    for (const mode of ["strict", "interactive"] as const) {
      const view = makeView({ mode, actions: [], to_act: 1 });
      const onFace = vi.fn();
      const { onAct, onSignal } = setup(
        { ...view, seats: view.seats.slice(0, 2) },
        { ...mobile, onFace },
      );
      const face = () => screen.getByTestId("signal-trigger").querySelector("img")!.src;
      const rest = face();
      await fireEvent.click(screen.getByTestId("signal-button"));
      const wink = screen.getByTestId<HTMLButtonElement>("signal-slot-signal_02");
      expect(wink.disabled).toBe(false);
      await fireEvent.pointerDown(wink, { pointerId: 1 });
      await fireEvent.pointerUp(wink, { pointerId: 1 });
      expect(face()).not.toBe(rest);
      expect(onFace).toHaveBeenCalledExactlyOnceWith("signal_02", SIGNAL_TAP_MS);
      expect(onAct).not.toHaveBeenCalled();
      expect(onSignal).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("makes it with a key or the bar on a computer, and shows the rival's", async () => {
    vi.useFakeTimers();
    const { seats, ...rest } = makeView({ actions: [], to_act: 1 });
    const onFace = vi.fn();
    const { onAct, onSignal } = setup(
      { ...rest, seats: seats.slice(0, 2) },
      { layout: "desktop", onFace, face: { seat: 1, signal: "signal_01" } },
    );
    expect(shown(screen.getByTestId("signal-bar"))).toBe(true);
    const src = (seat: number) =>
      screen.getByTestId(`seat-${seat}`).querySelector("img[data-variant]")?.getAttribute("src");
    expect(src(1)).toBe(avatarSrc(characterFor(1), "signal_01"));
    await fireEvent.keyDown(window, { code: "Digit8" });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS + 700);
    await tick();
    expect(src(0)).toBe(avatarSrc(characterFor(0), "signal_12"));
    await fireEvent.keyUp(window, { code: "Digit8" });
    expect(onFace).toHaveBeenCalledExactlyOnceWith("signal_12", 700);
    expect(onAct).not.toHaveBeenCalled();
    expect(onSignal).not.toHaveBeenCalled();
  });

  it("makes a signal from the tray, short with a tap and longer held", async () => {
    vi.useFakeTimers();
    const { onSignal } = setup(makeView({ mode: "interactive" }), mobile);
    const sheet = screen.getByTestId("signal-sheet");
    expect(sheet.dataset.open).toBe("false");
    await fireEvent.click(screen.getByTestId("signal-button"));
    expect(sheet.dataset.open).toBe("true");
    const nose = screen
      .getByTestId("signal-tray")
      .querySelector('[data-testid="signal-slot-signal_12"]')!;
    await fireEvent.pointerDown(nose, { pointerId: 1 });
    await fireEvent.pointerUp(nose, { pointerId: 1 });
    expect(onSignal).toHaveBeenLastCalledWith("signal_12", "nose", SIGNAL_TAP_MS);
    expect(sheet.dataset.open).toBe("false"); // made: the table is back in view
    // The viewer's own face opens it too.
    await fireEvent.click(screen.getByTestId("signal-trigger"));
    expect(sheet.dataset.open).toBe("true");
    await fireEvent.pointerDown(nose, { pointerId: 1 });
    vi.advanceTimersByTime(SIGNAL_PRESS_MS + 1500);
    await fireEvent.pointerUp(nose, { pointerId: 1 });
    expect(onSignal).toHaveBeenLastCalledWith("signal_12", "nose", 1500);
    // Sliding off before letting go makes none, and leaves the tray open.
    await fireEvent.click(screen.getByTestId("signal-button"));
    await fireEvent.pointerDown(nose, { pointerId: 1 });
    await fireEvent.pointerUp(nose, { pointerId: 1, clientX: 300, clientY: 300 });
    expect(onSignal).toHaveBeenCalledTimes(2);
    expect(sheet.dataset.open).toBe("true");
  });

  it("plays nothing under the tray, nor with the end of the tap that closes it", async () => {
    vi.useFakeTimers();
    const play = action("play", { card: { number: 1, suit: "sword" } });
    setup(makeView({ mode: "interactive", phase: "playing", actions: [play] }), mobile);
    const playable = () =>
      screen.getAllByTestId<HTMLButtonElement>("hand-card").filter((card) => !card.disabled).length;
    const cover = screen.getByTestId("sheet-cover");
    expect(playable()).toBeGreaterThan(0);
    expect(shown(cover)).toBe(false);
    await fireEvent.click(screen.getByTestId("signal-button"));
    expect(playable()).toBe(0);
    const nose = screen.getByTestId("signal-slot-signal_12");
    await fireEvent.pointerDown(nose, { pointerId: 1 });
    await fireEvent.pointerUp(nose, { pointerId: 1 });
    expect(screen.getByTestId("signal-sheet").dataset.open).toBe("false");
    expect(shown(cover)).toBe(true);
    expect(playable()).toBe(0);
    await vi.advanceTimersByTimeAsync(500);
    expect(shown(cover)).toBe(false);
    expect(playable()).toBeGreaterThan(0);
  });

  it("offers in the tray only the turn's signals in strict mode, and says when there are none", async () => {
    const legal = action("signal", { signal: "signal_05" });
    const { onAct } = setup(makeView({ actions: [legal] }), mobile);
    const tray = within(screen.getByTestId("signal-tray"));
    expect(tray.getByTestId<HTMLButtonElement>("signal-slot-signal_01").disabled).toBe(true);
    const three = tray.getByTestId<HTMLButtonElement>("signal-slot-signal_05");
    await fireEvent.pointerDown(three, { pointerId: 1 });
    await fireEvent.pointerUp(three, { pointerId: 1 });
    expect(onAct).toHaveBeenCalledWith(legal);
    cleanup();
    setup(makeView({ actions: [], to_act: 1 }), mobile);
    expect(screen.getByTestId("signal-note").textContent).toContain("en tu turno");
  });
});

describe("a bot's signal", () => {
  const face = (seat: number) =>
    screen.getByTestId(`badge-${seat}`).querySelector("img")!.getAttribute("src");

  it("is seen from a partner with nothing to tap: the table starts looking at them", () => {
    setup(makeView({ signals_seen: [{ seat: 4, signal: "signal_05", round: 0 }] }));
    expect(screen.getByTestId("play-area").dataset.focus).toBe("4");
    expect(face(4)).toContain("signal_05");
  });

  it("of a rival waits, unannounced, until the viewer happens to look", async () => {
    setup(makeView({ signals_seen: [{ seat: 3, signal: "signal_05", round: 0 }] }));
    expect(face(3)).not.toContain("signal_05");
    await fireEvent.click(screen.getByTestId("badge-3").querySelector("button")!);
    expect(face(3)).toContain("signal_05");
  });
});
