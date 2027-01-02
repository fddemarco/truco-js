// @vitest-environment node
import { describe, expect, it } from "vitest";
import * as A from "../sim/actions.ts";
import { cardId as c } from "../sim/cards.ts";
import { Duel } from "../sim/duel.ts";
import { Match } from "../sim/match.ts";
import { mix, Rng } from "../sim/rng.ts";
import { ROSTER } from "../roster.ts";
import { build, Observation, observe } from "./index.ts";
import { sureOfHand } from "./sure.ts";

/** A hand that seat 0 starts, with these moves made. */
function after(mine: number[], theirs: number[], moves: number[], opener = 0): Duel {
  const d = new Duel().deal([...mine, ...theirs], opener, 10, 10);
  for (const move of moves) d.apply(move);
  return d;
}
const offers = (d: Duel) => {
  const obs = observe(d, d.toAct, new Observation());
  return [...obs.legal.subarray(0, obs.nLegal)];
};

const ANCHO = c(1, "sword");
const CLUB = c(1, "club");
const SEVEN = c(7, "sword");
const THREE = c(3, "cup");
const [FOUR, FIVE, SIX] = [c(4, "coin"), c(5, "cup"), c(6, "club")];
const CINCO_COIN = c(5, "coin");

describe("a hand that is lost", () => {
  it("isn't raised when the card to beat is one nobody can", () => {
    // I win the first round, the rival the second, and it leads the third with the ancho.
    const d = after(
      [THREE, FOUR, SIX],
      [FIVE, CINCO_COIN, ANCHO],
      [THREE, FIVE, FOUR, CINCO_COIN, ANCHO],
    );
    expect(offers(d)).toEqual([SIX, A.DECK]);
  });

  it("can still be bluffed when the rival can't tell", () => {
    const d = after(
      [THREE, FOUR, SIX],
      [FIVE, CINCO_COIN, c(2, "coin")],
      [THREE, FIVE, FOUR, CINCO_COIN, c(2, "coin")],
    );
    expect(offers(d)).toContain(A.TRUCO);
  });
});

describe("a hand that is won", () => {
  const cards = (d: Duel, seat = d.toAct) =>
    sureOfHand(observe(d, seat, new Observation()).d, seat);

  it("isn't folded: no quiero and folding aren't there", () => {
    // I win the first and have the two best cards left in the deck.
    const d = after([c(3, "coin"), ANCHO, CLUB], [FOUR, FIVE, SIX], [c(3, "coin"), FOUR]);
    expect(cards(d)).toBe(true);
    expect(offers(d)).not.toContain(A.DECK);
    d.apply(CLUB);
    d.apply(A.TRUCO);
    expect(offers(d)).toEqual(expect.arrayContaining([A.QUIERO, A.RETRUCO]));
    expect(offers(d)).not.toContain(A.NO_QUIERO);
  });

  it("counts that a card can be played only once", () => {
    // After the first round, the ancho beats one of these two, not both.
    const won = after([THREE, CLUB, SEVEN], [FOUR, FIVE, SIX], [THREE, FOUR]);
    expect(cards(won)).toBe(true);
    const lost = after([FOUR, CLUB, SEVEN], [THREE, FIVE, SIX], [FOUR, THREE, FIVE]);
    expect(cards(lost)).toBe(false);
  });

  it("knows the hands that a tally said aloud leaves", () => {
    // With the 12 of clubs and the 4 of cups out, 24 leaves a face card or the 4 of clubs: the 2
    // beats them all.
    const mine = [CINCO_COIN, c(6, "sword"), c(2, "club")];
    const theirs = [c(12, "club"), c(4, "cup"), c(11, "cup")];
    const cardsOut = [theirs[0], mine[0], theirs[1], mine[1]];
    expect(cards(after(mine, theirs, [A.ENVIDO, A.QUIERO, ...cardsOut], 1))).toBe(true);
    expect(cards(after(mine, theirs, cardsOut, 1))).toBe(false);
  });

  it("refuses no envido with 33 leading", () => {
    const d = after([c(7, "cup"), c(6, "cup"), FOUR], [FIVE, CINCO_COIN, SIX], [FOUR, A.ENVIDO]);
    expect(offers(d)).not.toContain(A.NO_QUIERO);
    expect(offers(d)).toContain(A.QUIERO);
    // The same playing last can be tied by the hand.
    const last = after([FIVE, CINCO_COIN, SIX], [c(7, "cup"), c(6, "cup"), FOUR], [A.ENVIDO]);
    expect(offers(last)).toContain(A.NO_QUIERO);
  });
});

it("no bot of the table is offered nonsense, nor makes a move it isn't offered", () => {
  const obs = new Observation();
  let sure = 0;
  for (const [i, { spec }] of ROSTER.entries()) {
    const rng = new Rng(mix(6, i));
    const bots = [build(spec), build(ROSTER[(i + 5) % ROSTER.length].spec)];
    for (let g = 0; g < 4; g++) {
      const p = new Match(30, g & 1);
      for (const b of bots) b.reset?.();
      while (!p.finished) {
        const d = p.deal(rng);
        while (!d.finished) {
          const seat = d.toAct;
          const action = bots[seat].act(observe(d, seat, obs), rng);
          expect(obs.isLegal(action)).toBe(true);
          if (sureOfHand(obs.d, seat)) {
            sure++;
            expect(action === A.DECK || (action === A.NO_QUIERO && !d.answeringEnvido())).toBe(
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
