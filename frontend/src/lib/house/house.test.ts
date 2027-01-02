import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import HouseTable from "./HouseTable.svelte";
import { flightsOf, type Box } from "./flights";
import { stepBeat } from "./session.svelte";
import TIMES from "./times";
import { eventText, stepText } from "./text";
import { arrange, type Card, type HouseEvent, type HouseView } from "./types";

const c = (number: number, suit: string) => ({ number, suit });
const ev = (kind: string, extra: Partial<HouseEvent> = {}) =>
  ({
    seat: null,
    kind,
    card: null,
    cards: null,
    number: null,
    target: null,
    team: null,
    ...extra,
  }) as HouseEvent;

const seat = (i: number, house = 0, top: Card | null = null) => ({
  seat: i,
  name: ["Ana", "Beto", "Caro"][i],
  character: "rock" as const,
  marker: null,
  kind: i === 0 ? ("human" as const) : ("bot" as const),
  joined: true,
  online: true,
  forfeit_at: null,
  cards: 3,
  house,
  top,
});

const coin5 = c(5, "coin");
const king = c(12, "cup");

function makeView(extra: Partial<HouseView> = {}): HouseView {
  return {
    id: "c1",
    game: "house",
    version: 3,
    server_ms: 0,
    started: true,
    seats: [seat(0, 3, c(5, "club")), seat(1, 6, c(5, "cup")), seat(2)],
    score: [0, 0, 0],
    to_act: 0,
    can_deal: false,
    deal_at: null,
    events: [ev("deal", { seat: 1, cards: [coin5] })],
    me: 0,
    step: 5,
    target: 1,
    hand_number: 1,
    dealer: 2,
    table: [c(5, "sword"), c(12, "coin"), c(3, "club")],
    my_cards: [coin5, king, c(1, "coin")],
    stock: 18,
    last_taker: 1,
    moves: [
      { kind: "take", card: coin5, target: null },
      { kind: "add", card: coin5, target: null },
      { kind: "steal", card: coin5, target: 1 },
      { kind: "take", card: king, target: null },
    ],
    assisted: false,
    hint: null,
    last_hand: null,
    winner: null,
    finished: false,
    steps: [],
    base: null,
    ...extra,
  } as HouseView;
}

function table(view: HouseView, beat: Record<string, unknown> = {}) {
  const onPlay = vi.fn(async () => {});
  const idle = { events: [], busy: false, thinking: false, beatSeat: null };
  render(HouseTable, { props: { ...idle, ...beat, view, onPlay } as never });
  return onPlay;
}
const inHand = (name: RegExp) =>
  within(screen.getByTestId("my-hand")).getByRole("button", { name });
const prompt = () => screen.getByTestId("prompt").textContent?.trim();

describe("the steal the house table", () => {
  it("plays a card that does one thing with one tap", async () => {
    const onPlay = table(makeView());
    expect(prompt()).toContain("Te toca");
    await fireEvent.click(inHand(/12 de copas/));
    expect(onPlay).toHaveBeenCalledWith({ kind: "take", card: king, target: null });
  });

  it("asks where a card goes when it could do more, on the places themselves", async () => {
    const onPlay = table(makeView());
    await fireEvent.click(inHand(/5 de oros/));
    expect(onPlay).not.toHaveBeenCalled();
    expect(prompt()).toContain("¿Qué hacés con el 5 de oros?");
    expect(screen.getByRole("button", { name: /Levantar de la mesa/ })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Agregar el 5 de oros/ })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: /Robarle la casita a Beto/ }));
    expect(onPlay).toHaveBeenCalledWith({ kind: "steal", card: coin5, target: 1 });
  });

  it("lets go of a card on a second tap or Escape", async () => {
    const onPlay = table(makeView());
    const five = inHand(/5 de oros/);
    await fireEvent.click(five);
    expect(five.getAttribute("aria-pressed")).toBe("true");
    await fireEvent.click(five);
    expect(five.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.keyDown(window, { key: "1" });
    expect(five.getAttribute("aria-pressed")).toBe("true");
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(five.getAttribute("aria-pressed")).toBe("false");
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("plays from the keyboard, and only what is legal", async () => {
    const onPlay = table(makeView());
    await fireEvent.keyDown(window, { key: "3" });
    expect((inHand(/1 de oros/) as HTMLButtonElement).disabled).toBe(true);
    expect(onPlay).not.toHaveBeenCalled();
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPlay).toHaveBeenCalledOnce();
  });

  it("sends one move while the last is on its way", async () => {
    let arrive = () => {};
    const onPlay = vi.fn(() => new Promise<void>((done) => (arrive = done)));
    const props = { events: [], busy: false, thinking: false, beatSeat: null };
    render(HouseTable, { props: { ...props, view: makeView(), onPlay } });
    await fireEvent.click(inHand(/12 de copas/));
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPlay).toHaveBeenCalledOnce();
    arrive();
  });

  it("says when a card has to be left on the table", () => {
    const moves = [coin5, king].map((card) => ({ kind: "discard" as const, card, target: null }));
    table(makeView({ moves }));
    expect(prompt()).toContain("No podés llevarte nada");
  });

  it("shows each house: how many cards and the one on top", () => {
    table(makeView());
    expect(screen.getByRole("img", { name: /Casita de Beto: 6 cartas.*5 de copas/ })).toBeTruthy();
    expect(screen.getByRole("img", { name: "Caro no tiene casita" })).toBeTruthy();
    expect(screen.getByTestId("stock").textContent).toContain("18");
  });

  it("lets nothing be played out of turn, or by a spectator", async () => {
    const onPlay = table(makeView({ to_act: 1, moves: [] }));
    expect(prompt()).toBe("Juega Beto");
    await fireEvent.keyDown(window, { key: "2" });
    expect(onPlay).not.toHaveBeenCalled();
  });

  it("seats everyone across for a spectator", () => {
    table(makeView({ me: null, my_cards: [], moves: [] }));
    expect(screen.queryByTestId("my-hand")).toBeNull();
    expect(screen.getByTestId("seat-0")).toBeTruthy();
  });

  it("marks the hint in assisted mode", () => {
    const hint = { kind: "steal" as const, card: coin5, target: 1 };
    table(makeView({ assisted: true, hint }));
    expect(screen.getByTestId("hint").textContent).toContain("Robarle la casita a Beto");
    expect(screen.getAllByTestId("hint-card")).toHaveLength(1);
  });

  it("tells a robbery to whoever suffers it", () => {
    const steal = ev("steal", { seat: 1, target: 0, card: c(5, "cup"), number: 3 });
    table(makeView({ to_act: 2 }), { events: [steal, ev("deal", { seat: 2 })], busy: true });
    expect(screen.getByText("¡Beto te robó la casita! (3)")).toBeTruthy();
    expect(screen.getByTestId("house-0").className).toContain("robbed");
  });

  it("shows who has the most cards between hands, and the hands won", () => {
    table(
      makeView({
        to_act: null,
        target: 2,
        score: [0, 1, 0],
        last_hand: { cards: [12, 20, 8], winner: 1 },
        moves: [],
        my_cards: [],
      }),
    );
    expect(screen.getByRole("heading", { name: "La mano es de Beto" })).toBeTruthy();
    const rows = within(screen.getByTestId("result")).getAllByRole("listitem");
    expect(rows.map((r) => r.getAttribute("data-testid"))).toEqual([
      "result-1",
      "result-0",
      "result-2",
    ]);
    expect(rows[0].textContent).toContain("Manos ganadas: 1 de 2");
    expect(screen.getByTestId("score").textContent).toContain("Beto");
  });

  it("says a tie is played again, and who won the match", () => {
    const over = { to_act: null, moves: [], my_cards: [] };
    table(makeView({ ...over, last_hand: { cards: [16, 16, 8], winner: null } }));
    expect(screen.getByText("Empate en 16 cartas: se juega otra mano")).toBeTruthy();
    document.body.innerHTML = "";
    const last_hand = { cards: [22, 10, 8], winner: 0 };
    table(makeView({ ...over, last_hand, winner: 0, finished: true }));
    expect(screen.getByText("¡Ana gana la partida!")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Nueva partida" }).getAttribute("href")).toBe("/house");
  });
});

describe("the table's places", () => {
  const [a, b, d, e] = [c(1, "coin"), c(2, "coin"), c(3, "coin"), c(4, "coin")];

  it("keeps every card where it is, and fills the first place left free", () => {
    const start = arrange([], [a, b, d]);
    expect(start).toEqual([a, b, d]);
    const taken = arrange(start, [a, d]);
    expect(taken).toEqual([a, null, d]);
    expect(arrange(taken, [a, d, e])).toEqual([a, e, d]);
    expect(arrange(taken, [a])).toEqual([a]);
    expect(arrange([a, b], [d, e])).toEqual([d, e]);
  });
});

describe("cards on their way", () => {
  const at = (x: number): Box => ({ x, y: 0, width: 10 });
  const before = new Map([
    ["house:0", at(1)],
    ["house:1", at(2)],
    ["hand:1", at(3)],
    ["card:7-coin", at(4)],
    ["card:7-cup", at(5)],
  ]);
  const after = new Map([
    ["house:0", at(10)],
    ["house:1", at(20)],
    ["card:4-coin", at(30)],
  ]);
  const move = (events: HouseEvent[]) =>
    flightsOf(events, before, after).map((f) => [f.id, f.from.x, f.to.x, f.pile]);

  it("sends a stolen house across, and the card that stole it", () => {
    const steal = ev("steal", { seat: 1, target: 0, card: c(5, "coin") });
    expect(move([steal])).toEqual([
      ["5-coin", 1, 20, true],
      ["5-coin", 3, 20, false],
    ]);
  });

  it("sends the table's cards and one's own from their place", () => {
    const take = ev("take", { seat: 0, card: c(7, "coin"), cards: [c(7, "cup")] });
    expect(move([take])).toEqual([
      ["7-cup", 5, 10, false],
      ["7-coin", 4, 10, false],
    ]);
  });

  it("sends a card that stays to its place on the table, and nothing for a deal", () => {
    expect(move([ev("discard", { seat: 1, card: c(4, "coin") })])).toEqual([
      ["4-coin", 3, 30, false],
    ]);
    expect(move([ev("deal", { seat: 1 }), ev("hand_end")])).toEqual([]);
    expect(flightsOf([ev("add", { seat: 1, card: c(4, "coin") })], new Map(), after)).toEqual([]);
  });
});

describe("steal the house's words and beats", () => {
  it("has a line for each event", () => {
    const view = makeView();
    const card = c(7, "coin");
    const say = (kind: string, extra = {}) => eventText(ev(kind, { seat: 1, ...extra }), view);
    expect(say("deal", { cards: [card] })).toBe("Reparte Beto");
    expect(say("take", { card, cards: [c(7, "cup")] })).toBe(
      "Beto se lleva 2 cartas con el 7 de oros",
    );
    expect(say("steal", { card, target: 2, number: 4 })).toBe(
      "¡Beto le roba la casita a Caro! (4)",
    );
    expect(say("add", { card })).toBe("Beto agrega el 7 de oros a su casita");
    expect(say("discard", { card })).toBe("Beto tira el 7 de oros");
    expect(say("result", { team: 2 })).toBe("¡Caro gana la partida!");
    expect(say("hand_end")).toBeNull();
  });

  it("says what was played rather than the deal after it", () => {
    const view = makeView();
    const discard = ev("discard", { seat: 1, card: c(4, "coin") });
    expect(stepText([discard, ev("deal", { seat: 2 })], view)).toBe("Beto tira el 4 de oros");
    expect(stepText([ev("deal", { seat: 2 })], view)).toBe("Se reparten tres cartas más");
    expect(stepText([], view)).toBe("");
  });

  it("gives others a moment to think and a robbery more time, within the server's wait", () => {
    const view = makeView();
    const beat = (kind: string, seat: number | null, more: string[] = []) =>
      stepBeat({ index: 1, seat, events: [kind, ...more].map((k) => ev(k)), view }, 0);
    expect(beat("discard", 0).think).toBe(0);
    expect(beat("discard", 1).think).toBe(TIMES.think.ms);
    expect(beat("steal", 0).ms).toBeGreaterThan(beat("take", 0).ms);
    expect(beat("deal", null).think).toBe(0);
    // SHOW_MS in backend/app/games/house/session.py
    for (const kind of ["discard", "steal", "take"])
      expect(beat(kind, 1, ["hand_end"]).ms).toBeLessThanOrEqual(2000);
  });
});
