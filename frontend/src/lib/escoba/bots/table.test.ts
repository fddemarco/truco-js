// @vitest-environment node
import { describe, expect, it } from "vitest";
import { NUMBER, SUIT, SUITS } from "$lib/bots/sim/cards";
import { Rng } from "@juegos/lab/rng";
import { Hand, newDeck } from "../sim/game";
import type { EscobaView } from "../types";
import { observe } from "./bots";
import { decide, observeView } from "./table";

const card = (id: number) => ({ number: NUMBER[id], suit: SUITS[SUIT[id]] });

/** The view the server would send `seat` for a sim hand (the fields the bots read). */
function viewOf(hand: Hand, seat: number, score: number[]): EscobaView {
  return {
    id: "local.test",
    version: 7,
    me: seat,
    teams: hand.seating.teams,
    seats: hand.hands.map((h, i) => ({ seat: i, cards: h.length })),
    dealer: hand.dealer,
    my_cards: hand.hands[seat].map(card),
    table: hand.table.map(card),
    moves: hand
      .legal(seat)
      .map((m) => ({ card: card(m.card), take: m.take.map(card), escoba: false })),
    lifted: hand.piles.map((p) => p.map(card)),
    escobas: [...hand.escobas],
    stock: hand.stock.length,
    last_taker: hand.lastTaker < 0 ? null : hand.lastTaker,
    score,
    target: 15,
  } as unknown as EscobaView;
}

describe("escoba's bots at the table", () => {
  it("see in a seat's view what they see in the sim", () => {
    const deck = newDeck();
    new Rng(4).shuffle(deck);
    const hand = new Hand({ players: 2, teams: 2 }, 1, deck);
    for (let i = 0; i < 9; i++) {
      const seat = hand.toAct;
      expect(observeView(viewOf(hand, seat, [3, 5]))).toEqual(observe(hand, seat, [3, 5], 15));
      hand.play(seat, hand.legal(seat)[0]);
    }
  });

  it("pick one of the view's moves, falling back to dificil for a bot no longer rated", () => {
    const deck = newDeck();
    new Rng(9).shuffle(deck);
    const hand = new Hand({ players: 4, teams: 2 }, 0, deck);
    const view = viewOf(hand, hand.toAct, [0, 0]);
    for (const name of ["heur", "pimc", "gone"]) {
      const i = decide(view, name);
      expect(view.moves[i]).toBeDefined();
    }
  });
});
