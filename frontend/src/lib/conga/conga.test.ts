import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";
import ChinchonTable from "$lib/chinchon/ChinchonTable.svelte";
import { eventText } from "$lib/chinchon/text";
import type { ChinchonMove, ChinchonView } from "$lib/chinchon/types";
import { VARIANTS } from "$lib/chinchon/variants";
import { cards, type Card } from "$lib/learn/course";
import { isLocalRequest } from "$lib/local/localTable";

const seat = (i: number, name: string) => ({
  seat: i,
  name,
  character: "rock",
  marker: null,
  kind: i === 0 ? "human" : "bot",
  joined: true,
  online: true,
  forfeit_at: null,
  cards: 7,
  score: 0,
  out: false,
  rejoined: false,
});
const move = (kind: string, card: Card, extra = {}) =>
  ({ kind, card, source: null, points: null, chinchon: false, ...extra }) as ChinchonMove;

/** The hand, about to open the hand with eight cards. */
function opening(extra: Partial<ChinchonView> = {}): ChinchonView {
  const hand = cards("1o 2c 3c 4c 5c 6c 7c 12e");
  return {
    id: "k1",
    game: "conga",
    version: 1,
    seats: [seat(0, "Ana"), seat(1, "Beto")],
    score: [0, 0],
    to_act: 0,
    events: [],
    me: 0,
    step: 0,
    deck: 40,
    limit: 100,
    minus_ten: true,
    hand_number: 1,
    dealer: 1,
    phase: "discard",
    stock: 25,
    pile: null,
    my_cards: hand,
    arrangement: { melds: [hand.slice(0, 7)], loose: [hand[7]], points: 12 },
    drawn: null,
    moves: hand.slice(1).map((c) => move("discard", c)),
    cut_blocked: null,
    last_hand: null,
    winner: null,
    finished: false,
    steps: [],
    ...extra,
  } as ChinchonView;
}

function table(view: ChinchonView) {
  const handlers = { onDraw: vi.fn(), onThrow: vi.fn(), onCut: vi.fn() };
  render(ChinchonTable, {
    props: { view, events: [], busy: false, thinking: false, beatSeat: null, ...handlers },
  });
  return handlers;
}

describe("conga at chinchón's table", () => {
  it("tells the hand to open the pile (K3.2)", async () => {
    const { onThrow } = table(opening());
    expect(screen.getByText(/Sos mano: tirá una carta para abrir/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pozo vacío" })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "12 de espadas" }));
    await fireEvent.click(screen.getByRole("button", { name: "Tirar" }));
    expect(onThrow).toHaveBeenCalledWith({ number: 12, suit: "sword" });
  });

  it("stars the ace of coins, which can't be thrown (K1.1, K4.3)", async () => {
    table(opening());
    expect(screen.getAllByTestId("wild")).toHaveLength(1);
    await fireEvent.click(screen.getByRole("button", { name: "1 de oros, comodín" }));
    expect((screen.getByRole("button", { name: "Tirar" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("plays the ace of coins as any card in the deck with painted jokers", () => {
    table(opening({ deck: 50 }));
    expect(screen.queryByTestId("wild")).toBeNull();
  });

  it.each([
    ["first_round", /en la primera vuelta no se corta/],
    ["jokers", /con los dos comodines no se corta/],
    ["limit", /pasás el límite/],
  ] as const)("says why a cut isn't allowed: %s (K6)", (cut_blocked, words) => {
    table(opening({ cut_blocked }));
    expect(screen.getByText(words)).toBeTruthy();
  });

  it("cuts with a conga, and tells it", async () => {
    const king = { number: 12, suit: "sword" };
    const cut = move("cut", king, { points: 0, chinchon: true });
    const { onCut } = table(opening({ pile: opening().my_cards[1], moves: [cut] }));
    await fireEvent.click(screen.getByRole("button", { name: "12 de espadas" }));
    const button = screen.getByRole("button", { name: /Cortar ¡Conga!/ });
    await fireEvent.click(button);
    await fireEvent.click(button);
    expect(onCut).toHaveBeenCalledWith(king);
    const event = { kind: "chinchon", seat: 1 } as ChinchonView["events"][number];
    expect(eventText(event, opening())).toBe("¡Conga de Beto!");
  });

  it("opens conga's own rules and home from the table", () => {
    expect(VARIANTS.conga.home).toBe("/conga");
    expect(VARIANTS.conga.rules.es).toContain("## K6. Cortar");
    expect(VARIANTS.conga.rules.en).toContain("## K6. Cutting");
  });

  it("answers an offline conga game's moves in this browser", () => {
    expect(isLocalRequest(new Request("http://x/api/conga/local.ab/play"))).toBe(true);
  });
});
