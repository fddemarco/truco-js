/**
 * What one seat may know, and nothing else: the duel as that seat sees it. The rival's
 * unplayed cards are hidden (-1 in `d.dealt` and `d.hand`); everything said and played is
 * there. Bots only ever get an `Observation`, so they can't cheat, and a search bot fills
 * the hidden cards with a sample (`Duel.copyFrom` + its own deal) to play the hand out.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, Duel } from "../sim/duel.ts";
import { lost } from "./decided.ts";
import { sureOfEnvido, sureOfHand } from "./sure.ts";

export class Observation {
  /** The duel with the rival's hidden cards masked. Read it; never apply moves to it. */
  readonly d = new Duel();
  seat = 0;
  /** The moves it may make: the legal ones that make sense (`leaveOutNonsense`). */
  readonly legal = new Int8Array(A.MAX_LEGAL);
  nLegal = 0;

  get rival(): number {
    return 1 - this.seat;
  }

  /** My cards still in hand. */
  myCards(out: { [i: number]: number }): number {
    let n = 0;
    for (let i = this.seat * 3; i < this.seat * 3 + 3; i++) {
      if (this.d.hand[i] >= 0) out[n++] = this.d.hand[i];
    }
    return n;
  }

  myTally(): number {
    return this.d.tallyOf(this.seat);
  }

  isLegal(action: number): boolean {
    for (let i = 0; i < this.nLegal; i++) if (this.legal[i] === action) return true;
    return false;
  }
}

/** Fills `obs` with what `seat` sees of `duel` (the seat to act), and the moves it is offered. */
export function observe(duel: Duel, seat: number, obs: Observation): Observation {
  leaveOutNonsense(look(duel, seat, obs));
  return obs;
}

/** The same with every legal move: for the thousands of hands that a search plays out. */
export function look(duel: Duel, seat: number, obs: Observation): Observation {
  const d = obs.d.copyFrom(duel);
  obs.seat = seat;
  const r = 1 - seat;
  for (let i = r * 3; i < r * 3 + 3; i++) {
    d.hand[i] = -1;
    d.dealt[i] = -1;
  }
  // The rival's played cards are public: put them back in `dealt`, in play order.
  let k = r * 3;
  for (let i = 0; i < d.rounds * 2 + d.inRound; i++) {
    if (d.playedBy[i] === r) d.dealt[k++] = d.played[i];
  }
  obs.nLegal = duel.legal(obs.legal);
  return obs;
}

/** Whether the rival's card on the table takes the hand, as anybody looking can tell: no card
 * still to be seen would change it. */
function isLost(d: Duel, me: number): boolean {
  if (d.rounds === 0 || d.inRound !== 1 || d.playedBy[d.rounds * 2] === me) return false;
  const played = d.played.subarray(0, d.rounds * 2 + 1);
  const ranks = RANK;
  const theirs = ranks[played[d.rounds * 2]];
  let best = 0;
  for (let c = 0; c < ranks.length; c++) {
    if (ranks[c] <= best || played.includes(c)) continue;
    best = ranks[c];
    if (best > theirs) return false; // some card takes this round
  }
  return lost(d.results, d.rounds, me, d.opener, best, theirs);
}

/**
 * Takes out what no player would do, for every bot, weak or strong
 * (docs/adr/2026-12-28-bots-know-when-the-hand-is-decided.md):
 *
 * - to raise or to pay a truco in a hand that is lost and everybody can tell. A last-round bluff
 *   stays: there the rival can't.
 * - to fold a hand, or refuse an envido, that it is sure to win.
 */
function leaveOutNonsense(obs: Observation): void {
  const { d, seat } = obs;
  const answering = d.phase === ANSWERING;
  const onEnvido = d.answeringEnvido();
  let out: (action: number) => boolean;
  if (isLost(d, seat)) {
    // Refusing ends the match, or paying loses no more: then it may as well pay.
    const ends = answering && d.liveScore(1 - seat) + d.trucoAccepted + 1 >= d.target;
    out = (a) => A.isTruco(a) || (a === A.QUIERO && !ends);
  } else if (sureOfHand(d, seat)) {
    const envido = !onEnvido || sureOfEnvido(d, seat);
    out = (a) => a === A.DECK || (a === A.NO_QUIERO && envido);
  } else if (onEnvido && sureOfEnvido(d, seat)) out = (a) => a === A.DECK || a === A.NO_QUIERO;
  else return;
  let n = 0;
  for (let i = 0; i < obs.nLegal; i++) if (!out(obs.legal[i])) obs.legal[n++] = obs.legal[i];
  obs.nLegal = n;
}

/** The move to make when a bot of fixed rules, which doesn't look at what it is offered, picks
 * one that isn't: the other answer, or its lowest card. */
export function offered(obs: Observation, action: number): number {
  if (obs.isLegal(action)) return action;
  if (obs.isLegal(A.QUIERO)) return A.QUIERO;
  if (obs.isLegal(A.NO_QUIERO)) return A.NO_QUIERO;
  let lowest = -1;
  for (let i = 0; i < obs.nLegal; i++) {
    const a = obs.legal[i];
    if (A.isPlay(a) && (lowest < 0 || RANK[a] < RANK[lowest])) lowest = a;
  }
  return lowest;
}
