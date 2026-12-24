import { describe, expect, it } from "vitest";
import type { BotState } from "$lib/api/client";
import * as A from "$lib/bots/sim/actions";
import { cardId } from "$lib/bots/sim/cards";
import { braggingLine, cardLine, situation, Whisperer } from "./whispers";

const ancho = cardId(1, "espada");
const tres = cardId(3, "oro");
const cuatro = cardId(4, "copa");

function state(hand: number[], moves: number[][] = []): BotState {
  return {
    seat: 0,
    version: 1,
    target: 30,
    to_act: 0,
    finished: false,
    mano: 0,
    score: [0, 0],
    hand,
    moves,
    points: [0, 0],
    said: [-1, -1],
    legal: [],
    players: 2,
    seen: [],
    duel: [],
    falta: 0,
    flor: false,
    next: null,
  };
}

describe("the champion's whispers", () => {
  it("names the cards worth bragging about, best first", () => {
    expect(braggingLine([cuatro, tres, ancho]).es).toBe("ancho de espadas y un tres");
    expect(braggingLine([cuatro, tres, ancho]).en).toBe("ancho de espadas and a tres");
    expect(braggingLine([cuatro]).es).toBe("lo que hay");
    expect(cardLine(ancho).es).toBe("el ancho de espadas");
    expect(cardLine(cuatro).es).toMatch(/^el 4 de copa/);
  });

  it("tells each move by its situation: the card's place, the tanto, what is answered", () => {
    const hand = [ancho, tres, cuatro];
    expect(situation(ancho, state(hand))).toBe("play_best");
    expect(situation(cuatro, state(hand))).toBe("play_low");
    expect(situation(tres, state(hand))).toBe("play_mid");
    // 7 + 6 of oro: 33, a strong envido; three suits apart: a bluff.
    const siete = cardId(7, "oro");
    const seis = cardId(6, "oro");
    expect(situation(A.ENVIDO, state([siete, seis, cuatro]))).toBe("envido_strong");
    expect(situation(A.ENVIDO, state(hand))).toBe("envido_bluff");
    expect(situation(A.QUIERO, state(hand, [[1, A.ENVIDO]]))).toBe("envido_quiero");
    expect(situation(A.NO_QUIERO, state(hand, [[1, A.TRUCO]]))).toBe("truco_no_quiero");
    expect(situation(A.TRUCO, state(hand))).toBe("truco_strong");
    expect(situation(A.TRUCO, state([cuatro, cardId(5, "basto"), cardId(6, "copa")]))).toBe(
      "truco_bluff",
    );
    expect(situation(A.RETRUCO, state(hand, [[1, A.TRUCO]]))).toBe("raise");
    expect(situation(A.MAZO, state(hand))).toBe("mazo");
  });

  it("fills in the tanto and the cards", () => {
    const w = new Whisperer(() => 0);
    const hand = [cardId(7, "oro"), cardId(6, "oro"), cuatro];
    expect(w.line(A.ENVIDO, state(hand)).es).toContain("33");
    const raise = w.line(A.RETRUCO, state([ancho, tres, cuatro], [[1, A.TRUCO]]));
    expect(raise.es).toContain("ancho de espadas y un tres");
  });

  it("never repeats a line back to back in a situation", () => {
    let seed = 1;
    const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const w = new Whisperer(random);
    const s = state([ancho, tres, cuatro]);
    let last = "";
    for (let i = 0; i < 50; i++) {
      const line = w.line(A.TRUCO, s).es;
      expect(line).not.toBe(last);
      last = line;
    }
  });
});
