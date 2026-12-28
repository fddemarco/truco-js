/**
 * What a seat is sure of from its own cards and what is on the table, one against one: that it
 * wins the mano, or the envido, whatever the rival holds. `observe` (`obs.ts`) doesn't offer a
 * bot to fold then (docs/adr/2026-12-28-bots-know-when-the-mano-is-decided.md).
 */

import { DECK_SIZE, RANK, tanto } from "../sim/cards.ts";
import { NOBODY, PARDA, type Duel } from "../sim/duel.ts";

const RANKS = 15;
/** The four bravas are the ranks from here up, each a single card. */
const BRAVA = 11;
const ME = 0;
const THEM = 1;

/** How many cards of each rank there are. */
const DECK = new Int8Array(RANKS);
for (let c = 0; c < DECK_SIZE; c++) DECK[RANK[c]]++;

/** The cards the rival can still hold: all but mine and the ones it played. */
function unseen(d: Duel, me: number, shown: number[]): number[] {
  const mine = d.dealt.subarray(me * 3, me * 3 + 3);
  const out: number[] = [];
  for (let c = 0; c < DECK_SIZE; c++) if (!mine.includes(c) && !shown.includes(c)) out.push(c);
  return out;
}

/** Who wins the mano with these rondas (ME, THEM or PARDA), or NOBODY while undecided (7.6). */
function winnerOf(rondas: number[], mano: number): number {
  const [a, b, c] = rondas;
  if (rondas.length < 2) return NOBODY;
  if (a === PARDA && b !== PARDA) return b;
  if (a !== PARDA && (b === PARDA || b === a)) return a;
  if (rondas.length < 3) return NOBODY;
  return c !== PARDA ? c : a !== PARDA ? a : mano;
}

/** What the rival may still play, asked as the mano is played out in the search. */
type Rival = {
  /** Whether it can play this rank next. */
  has(rank: number): boolean;
  /** It plays it, or takes it back. */
  play(rank: number): void;
  back(rank: number): void;
};

/** Nothing is known of its hand: it may have any card not seen. */
class AnyHand implements Rival {
  private readonly left = DECK.slice();
  constructor(d: Duel, me: number) {
    for (let i = me * 3; i < me * 3 + 3; i++) this.left[RANK[d.dealt[i]]]--;
    for (let i = 0; i < d.rondas * 2 + d.inRonda; i++)
      if (d.playedBy[i] !== me) this.left[RANK[d.played[i]]]--;
  }
  has = (rank: number) => this.left[rank] > 0;
  play = (rank: number) => void this.left[rank]--;
  back = (rank: number) => void this.left[rank]++;
}

/** It said its tanto (11.5): only the hands that add up to it. */
class SaidHand implements Rival {
  /** Its hidden ranks, one or two (0: none). */
  private readonly hands = new Set<number>();
  private readonly gone: number[] = [];
  constructor(cards: number[], shown: number[], said: number) {
    const [a, b] = shown;
    for (let i = 0; i < cards.length; i++) {
      if (b !== undefined) {
        if (tanto(a, b, cards[i]) === said) this.hands.add(RANK[cards[i]] * RANKS);
      } else
        for (let j = i + 1; j < cards.length; j++)
          if (tanto(a, cards[i], cards[j]) === said) {
            this.hands.add(RANK[cards[i]] * RANKS + RANK[cards[j]]);
            this.hands.add(RANK[cards[j]] * RANKS + RANK[cards[i]]);
          }
    }
  }
  get known(): boolean {
    return this.hands.size > 0;
  }
  has = (rank: number) => {
    const [first] = this.gone;
    for (const hand of this.hands) {
      const one = Math.floor(hand / RANKS);
      if (first === undefined ? one === rank : one === first && hand % RANKS === rank) return true;
    }
    return false;
  };
  play = (rank: number) => void this.gone.push(rank);
  back = () => void this.gone.pop();
}

/** Whether `me` wins the mano whatever the rival holds and plays, choosing its cards without
 * seeing the rival's. */
export function sureOfMano(d: Duel, me: number): boolean {
  const them = 1 - me;
  const table = d.inRonda ? RANK[d.played[d.rondas * 2]] : 0;
  const theirs = table > 0 && d.playedBy[d.rondas * 2] === them;
  const nShown = d.rondas + (theirs ? 1 : 0);
  const said = d.said[them] >= 0 && nShown > 0 && nShown < 3;
  const mine: number[] = [];
  let bravas = table >= BRAVA && !theirs ? 1 : 0;
  for (let i = me * 3; i < me * 3 + 3; i++) {
    if (d.hand[i] < 0) continue;
    mine.push(RANK[d.hand[i]]);
    if (RANK[d.hand[i]] >= BRAVA) bravas++;
  }
  // Most manos of the first ronda end here, at no cost: two rondas are left to win against any
  // hand, and only a brava does that; a ronda the rival has already played can go to any card.
  if (d.rondas === 0 && !said && bravas < (theirs ? 1 : 2)) return false;

  const side = (seat: number) => (seat === me ? ME : seat === them ? THEM : PARDA);
  let rival: Rival = new AnyHand(d, me);
  if (said) {
    const shown: number[] = [];
    for (let i = 0; i < d.rondas * 2 + d.inRonda; i++)
      if (d.playedBy[i] === them) shown.push(d.played[i]);
    const hand = new SaidHand(unseen(d, me, shown), shown, d.said[them]);
    if (hand.known) rival = hand;
  }
  const mano = side(d.mano);

  /** From a turn: `onTable` is the rank played this ronda, 0 if none is. */
  const wins = (rondas: number[], turn: number, onTable: number): boolean => {
    const goesOn = (rank: number): boolean => {
      if (!onTable) return wins(rondas, 1 - turn, rank);
      const won = rank === onTable ? PARDA : rank > onTable ? turn : 1 - turn;
      const now = [...rondas, won];
      const winner = winnerOf(now, mano);
      return winner === NOBODY ? wins(now, won === PARDA ? mano : won, 0) : winner === ME;
    };
    if (turn === THEM) {
      for (let rank = RANKS - 1; rank > 0; rank--) {
        if (!rival.has(rank)) continue;
        rival.play(rank);
        const still = goesOn(rank);
        rival.back(rank);
        if (!still) return false;
      }
      return true;
    }
    for (let i = 0; i < mine.length; i++) {
      const rank = mine[i];
      if (!rank) continue;
      mine[i] = 0;
      const won = goesOn(rank);
      mine[i] = rank;
      if (won) return true;
    }
    return false;
  };
  return wins(Array.from(d.results.subarray(0, d.rondas), side), side(d.turn), table);
}

/** Whether `me` wins the envido whatever the rival holds: 33 and the tie, which is the mano's
 * (11.6). With less, two cards that nobody has seen always may add up to more. */
export function sureOfEnvido(d: Duel, me: number): boolean {
  return d.mano === me && d.tantoOf(me) === 33;
}
