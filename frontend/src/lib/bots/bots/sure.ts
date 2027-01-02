/**
 * What a seat is sure of from its own cards and what is on the table, one against one: that it
 * wins the hand, or the envido, whatever the rival holds. `observe` (`obs.ts`) doesn't offer a
 * bot to fold then (docs/adr/2026-12-28-bots-know-when-the-hand-is-decided.md).
 */

import { DECK_SIZE, RANK, tally } from "../sim/cards.ts";
import { NOBODY, TIE, type Duel } from "../sim/duel.ts";

const RANKS = 15;
/** The four top cards are the ranks from here up, each a single card. */
const TOP_CARD = 11;
const ME = 0;
const THEM = 1;
/** `TIE` and `NOBODY`, at hand: the search asks for them all the time, and a test run takes long
 * to read what another file exports. */
const OPEN = NOBODY;

/** How many cards of each rank there are. */
const DECK = new Int8Array(RANKS);
for (let c = 0; c < DECK_SIZE; c++) DECK[RANK[c]]++;

/** Who wins the hand (ME, THEM or TIE) once `n` rounds are closed, `a`, `b` and `c` being who
 * won each, or OPEN while undecided (7.6). */
function winnerOf(n: number, a: number, b: number, c: number, opener: number): number {
  if (n < 2) return OPEN;
  if (a === TIE && b !== TIE) return b;
  if (a !== TIE && (b === TIE || b === a)) return a;
  if (n < 3) return OPEN;
  return c !== TIE ? c : a !== TIE ? a : opener;
}

/** What the rival may still play, asked as the hand is played out in the search. */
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
    for (let i = 0; i < d.rounds * 2 + d.inRound; i++)
      if (d.playedBy[i] !== me) this.left[RANK[d.played[i]]]--;
  }
  has = (rank: number) => this.left[rank] > 0;
  play = (rank: number) => void this.left[rank]--;
  back = (rank: number) => void this.left[rank]++;
}

/** The pairs of cards that make each tally with a given one: `PAIRS[card][tally]`, one card
 * after the other. Filled as they are asked for, since looking for them each time is slow. */
const PAIRS: number[][][] = [];

function pairsFor(card: number, said: number): number[] {
  if (!PAIRS[card]) {
    const byTally: number[][] = Array.from({ length: 34 }, () => []);
    for (let a = 0; a < DECK_SIZE; a++)
      for (let b = a + 1; b < DECK_SIZE; b++)
        if (a !== card && b !== card) byTally[tally(card, a, b)].push(a, b);
    PAIRS[card] = byTally;
  }
  return PAIRS[card][said] ?? [];
}

/** It said its tally (11.5): only the hands that add up to it. `shown`: the cards it has played,
 * one or two. */
class SaidHand implements Rival {
  /** The ranks it can play next, a bit each; and after each of them, the ones left. */
  private first = 0;
  private readonly second = new Int32Array(RANKS);
  /** The first one it plays in the search, 0 if none yet, and how many it has played. */
  private gone = 0;
  private count = 0;
  constructor(mine: ArrayLike<number>, shown: number[], said: number) {
    const [card, played] = shown;
    const [x, y, z] = [mine[0], mine[1], mine[2]];
    const pairs = pairsFor(card, said);
    const ranks = RANK;
    for (let i = 0; i < pairs.length; i += 2) {
      const a = pairs[i];
      const b = pairs[i + 1];
      if (a === x || a === y || a === z || b === x || b === y || b === z) continue;
      if (played === undefined) {
        const [one, other] = [ranks[a], ranks[b]];
        this.first |= (1 << one) | (1 << other);
        this.second[one] |= 1 << other;
        this.second[other] |= 1 << one;
      } else if (a === played) this.first |= 1 << ranks[b];
      else if (b === played) this.first |= 1 << ranks[a];
    }
  }
  get known(): boolean {
    return this.first > 0;
  }
  has = (rank: number) => (((this.gone ? this.second[this.gone] : this.first) >> rank) & 1) > 0;
  play = (rank: number) => {
    if (this.count++ === 0) this.gone = rank;
  };
  back = () => {
    if (--this.count === 0) this.gone = 0;
  };
}

/** Whether `me` wins the hand whatever the rival holds and plays, choosing its cards without
 * seeing the rival's. */
export function sureOfHand(d: Duel, me: number): boolean {
  const them = 1 - me;
  const table = d.inRound ? RANK[d.played[d.rounds * 2]] : 0;
  const theirs = table > 0 && d.playedBy[d.rounds * 2] === them;
  const nShown = d.rounds + (theirs ? 1 : 0);
  const said = d.said[them] >= 0 && nShown > 0 && nShown < 3;
  const mine: number[] = [];
  let topCards = table >= TOP_CARD && !theirs ? 1 : 0;
  for (let i = me * 3; i < me * 3 + 3; i++) {
    if (d.hand[i] < 0) continue;
    mine.push(RANK[d.hand[i]]);
    if (RANK[d.hand[i]] >= TOP_CARD) topCards++;
  }
  // Most hands of the first round end here, at no cost: two rounds are left to win against any
  // hand, and only a top card does that; a round the rival has already played can go to any card.
  if (d.rounds === 0 && !said && topCards < (theirs ? 1 : 2)) return false;

  const side = (seat: number) => (seat === me ? ME : seat === them ? THEM : TIE);
  let rival: Rival = new AnyHand(d, me);
  if (said) {
    const shown: number[] = [];
    for (let i = 0; i < d.rounds * 2 + d.inRound; i++)
      if (d.playedBy[i] === them) shown.push(d.played[i]);
    const hand = new SaidHand(d.dealt.subarray(me * 3, me * 3 + 3), shown, d.said[them]);
    if (hand.known) rival = hand;
  }
  const opener = side(d.opener);

  /** From a turn, with `n` rounds closed that `a` and `b` won: `onTable` is the rank played this
   * round, 0 if none is. */
  const wins = (n: number, a: number, b: number, turn: number, onTable: number): boolean => {
    if (turn === THEM) {
      for (let rank = RANKS - 1; rank > 0; rank--) {
        if (!rival.has(rank)) continue;
        rival.play(rank);
        const still = after(n, a, b, turn, onTable, rank);
        rival.back(rank);
        if (!still) return false;
      }
      return true;
    }
    for (let i = 0; i < mine.length; i++) {
      const rank = mine[i];
      if (!rank) continue;
      mine[i] = 0;
      const won = after(n, a, b, turn, onTable, rank);
      mine[i] = rank;
      if (won) return true;
    }
    return false;
  };
  /** The same, once whoever's turn it is plays `rank`. */
  const after = (
    n: number,
    a: number,
    b: number,
    turn: number,
    onTable: number,
    rank: number,
  ): boolean => {
    if (!onTable) return wins(n, a, b, 1 - turn, rank);
    const won = rank === onTable ? TIE : rank > onTable ? turn : 1 - turn;
    const first = n === 0 ? won : a;
    const second = n === 1 ? won : b;
    const winner = winnerOf(n + 1, first, second, won, opener);
    if (winner !== OPEN) return winner === ME;
    return wins(n + 1, first, second, won === TIE ? opener : won, 0);
  };
  return wins(d.rounds, side(d.results[0]), side(d.results[1]), side(d.turn), table);
}

/** Whether `me` wins the envido whatever the rival holds: 33 and the tie, which is the hand's
 * (11.6). With less, two cards that nobody has seen always may add up to more. */
export function sureOfEnvido(d: Duel, me: number): boolean {
  return d.opener === me && d.tallyOf(me) === 33;
}
