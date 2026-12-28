// @vitest-environment node
import { describe, expect, it } from "vitest";
import { Rng } from "@juegos/lab/rng";
import { Hand, newDeck, type Config } from "../sim/game";
import { isComodin, numberOf, suitOf } from "../sim/melds";
import type { ChinchonView } from "../types";
import { observe } from "./bots";
import { decide, observeView, pieceId } from "./table";

const SUITS = ["espada", "basto", "oro", "copa"];
const card = (id: number) =>
  isComodin(id)
    ? { number: id - 47, suit: "comodin" }
    : { number: numberOf(id), suit: SUITS[suitOf(id)] };

const CONFIG: Config = { players: 3, deck: 50, limit: 100, menosDiez: true, reenganche: false };

/** The view the server would send `seat` for a sim hand (the fields the bots read). */
function viewOf(hand: Hand, seat: number, score: number[]): ChinchonView {
  return {
    id: "local.test",
    version: 3,
    me: seat,
    deck: 50,
    limit: 100,
    menos_diez: true,
    reenganche: false,
    seats: hand.hands.map((h, i) => ({ seat: i, cards: h.length, out: !hand.seats.includes(i) })),
    phase: hand.phase === 0 ? "robar" : "tirar",
    my_cards: hand.hands[seat].map(card),
    pozo_cards: hand.pozo.map(card),
    known: hand.known.map((k) => k.map(card)),
    stock: hand.stock.length,
    rebuilt: hand.rebuilt,
    score,
    moves: hand
      .legal(seat)
      .map((m) =>
        m.kind === "robar"
          ? { kind: "robar", source: m.source }
          : { kind: m.kind, card: card(m.card) },
      ),
  } as unknown as ChinchonView;
}

describe("chinchón's bots at the table", () => {
  it("name every card as the sim does", () => {
    for (let id = 0; id < 50; id++) expect(pieceId(card(id))).toBe(id);
  });

  it("see in a seat's view what they see in the sim", () => {
    const deck = newDeck(CONFIG);
    new Rng(2).shuffle(deck);
    const hand = new Hand(CONFIG, [0, 1, 2], 2, deck, () => {});
    const rng = new Rng(5);
    for (let i = 0; i < 30 && !hand.finished; i++) {
      const seat = hand.toAct;
      expect(observeView(viewOf(hand, seat, [4, 0, 9]))).toEqual(observe(hand, seat, [4, 0, 9]));
      const legal = hand.legal(seat).filter((m) => m.kind !== "cortar");
      hand.play(seat, legal[rng.int(legal.length)]);
    }
  });

  it("pick one of the view's moves, falling back to dificil for a bot no longer rated", () => {
    const deck = newDeck(CONFIG);
    new Rng(8).shuffle(deck);
    const hand = new Hand(CONFIG, [0, 1, 2], 0, deck, () => {});
    hand.play(hand.toAct, { kind: "robar", source: "pozo" });
    const view = viewOf(hand, hand.toAct, [0, 0, 0]);
    for (const name of ["heur", "gone"]) expect(view.moves[decide(view, name)]).toBeDefined();
  });
});
