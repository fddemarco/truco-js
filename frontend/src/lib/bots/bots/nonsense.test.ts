// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Partido } from "../sim/partido.ts";
import { mix, Rng } from "../sim/rng.ts";
import { ROSTER } from "../roster.ts";
import { build, Observation, observe } from "./index.ts";
import { sureOfMano } from "./sure.ts";

/** A mano that seat 0 starts, with these moves made. */
function after(mine: number[], theirs: number[], moves: number[], mano = 0): Duel {
  const d = new Duel().deal([...mine, ...theirs], mano, 10, 10);
  for (const move of moves) d.apply(move);
  return d;
}
const offers = (d: Duel) => {
  const obs = observe(d, d.toAct, new Observation());
  return [...obs.legal.subarray(0, obs.nLegal)];
};

const ANCHO = c(1, "espada");
const BASTO = c(1, "basto");
const SIETE = c(7, "espada");
const TRES = c(3, "copa");
const [CUATRO, CINCO, SEIS] = [c(4, "oro"), c(5, "copa"), c(6, "basto")];
const CINCO_ORO = c(5, "oro");

describe("a mano that is lost", () => {
  it("isn't raised when the card to beat is one nobody can", () => {
    // I win the first ronda, the rival the second, and it leads the third with the ancho.
    const d = after(
      [TRES, CUATRO, SEIS],
      [CINCO, CINCO_ORO, ANCHO],
      [TRES, CINCO, CUATRO, CINCO_ORO, ANCHO],
    );
    expect(offers(d)).toEqual([SEIS, A.MAZO]);
  });

  it("can still be bluffed when the rival can't tell", () => {
    const d = after(
      [TRES, CUATRO, SEIS],
      [CINCO, CINCO_ORO, c(2, "oro")],
      [TRES, CINCO, CUATRO, CINCO_ORO, c(2, "oro")],
    );
    expect(offers(d)).toContain(A.TRUCO);
  });
});

describe("a mano that is won", () => {
  const cards = (d: Duel, seat = d.toAct) =>
    sureOfMano(observe(d, seat, new Observation()).d, seat);

  it("isn't folded: no quiero and the mazo aren't there", () => {
    // I win the first and have the two best cards left in the deck.
    const d = after([c(3, "oro"), ANCHO, BASTO], [CUATRO, CINCO, SEIS], [c(3, "oro"), CUATRO]);
    expect(cards(d)).toBe(true);
    expect(offers(d)).not.toContain(A.MAZO);
    d.apply(BASTO);
    d.apply(A.TRUCO);
    expect(offers(d)).toEqual(expect.arrayContaining([A.QUIERO, A.RETRUCO]));
    expect(offers(d)).not.toContain(A.NO_QUIERO);
  });

  it("counts that a card can be played only once", () => {
    // After the first ronda, the ancho beats one of these two, not both.
    const won = after([TRES, BASTO, SIETE], [CUATRO, CINCO, SEIS], [TRES, CUATRO]);
    expect(cards(won)).toBe(true);
    const lost = after([CUATRO, BASTO, SIETE], [TRES, CINCO, SEIS], [CUATRO, TRES, CINCO]);
    expect(cards(lost)).toBe(false);
  });

  it("knows the hands that a tanto said aloud leaves", () => {
    // With the 12 de bastos and the 4 de copas out, 24 leaves a figura or the 4 de bastos: the 2
    // beats them all.
    const mine = [CINCO_ORO, c(6, "espada"), c(2, "basto")];
    const theirs = [c(12, "basto"), c(4, "copa"), c(11, "copa")];
    const cardsOut = [theirs[0], mine[0], theirs[1], mine[1]];
    expect(cards(after(mine, theirs, [A.ENVIDO, A.QUIERO, ...cardsOut], 1))).toBe(true);
    expect(cards(after(mine, theirs, cardsOut, 1))).toBe(false);
  });

  it("refuses no envido with 33 as mano", () => {
    const d = after(
      [c(7, "copa"), c(6, "copa"), CUATRO],
      [CINCO, CINCO_ORO, SEIS],
      [CUATRO, A.ENVIDO],
    );
    expect(offers(d)).not.toContain(A.NO_QUIERO);
    expect(offers(d)).toContain(A.QUIERO);
    // The same as pie can be tied by the mano.
    const pie = after([CINCO, CINCO_ORO, SEIS], [c(7, "copa"), c(6, "copa"), CUATRO], [A.ENVIDO]);
    expect(offers(pie)).toContain(A.NO_QUIERO);
  });
});

it("no bot of the table is offered nonsense, nor makes a move it isn't offered", () => {
  const obs = new Observation();
  let sure = 0;
  for (const [i, { spec }] of ROSTER.entries()) {
    const rng = new Rng(mix(6, i));
    const bots = [build(spec), build(ROSTER[(i + 5) % ROSTER.length].spec)];
    for (let g = 0; g < 4; g++) {
      const p = new Partido(30, g & 1);
      for (const b of bots) b.reset?.();
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) {
          const seat = d.toAct;
          const action = bots[seat].act(observe(d, seat, obs), rng);
          expect(obs.isLegal(action)).toBe(true);
          if (sureOfMano(obs.d, seat)) {
            sure++;
            expect(action === A.MAZO || (action === A.NO_QUIERO && !d.answeringEnvido())).toBe(
              false,
            );
          }
          d.apply(action);
        }
        p.close();
      }
    }
  }
  expect(sure).toBeGreaterThan(50);
});
