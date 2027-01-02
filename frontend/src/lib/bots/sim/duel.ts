/**
 * One opener of a one against one match (pica-pica format), strict mode: a fast port of
 * `backend/app/truco/hand.py`'s `Contest` for the bots, kept equal to it by the golden games
 * (`golden/`, `sim.test.ts`). The Python engine is the spec; a rule changes there first.
 *
 * Strict mode (the rulebook as the bots play it): only the seat in turn acts, every call is
 * sung in turn and blocks play until answered (13.2), envido is resolved from the real tallies
 * from the opener (11.4-11.6), and the right to raise the truco passes to whoever
 * accepted it (12.1). One against one there are no partners: no signals, no "nos vamos".
 *
 * Everything lives in fields and typed arrays allocated once, so `copyFrom` is a cheap
 * snapshot for search bots and the hot path allocates nothing.
 */

import * as A from "./actions.ts";
import { RANK, tally } from "./cards.ts";

export const PLAYING = 0;
export const ANSWERING = 1;
export const FINISHED = 2;
/** A round nobody won (7.2). */
export const TIE = 2;
export const NOBODY = -1;

const E = 0;
const R = 1;
const F = 2;
const ENVIDO_VALUE = [2, 3, 0];

// Annex B.2: the only envido sequences. A sequence is coded base 4, each call + 1.
const VALID = new Uint8Array(256);
for (const seq of [
  [E],
  [R],
  [F],
  [E, E],
  [E, R],
  [E, F],
  [R, F],
  [E, E, F],
  [E, E, R],
  [E, R, F],
  [E, E, R, F],
]) {
  VALID[seq.reduce((code, c) => code * 4 + c + 1, 0)] = 1;
}

/** A log entry: who did what, `seat << 6 | action`. */
export function logSeat(entry: number): number {
  return entry >> 6;
}
export function logAction(entry: number): number {
  return entry & 63;
}

export class Duel {
  /** Points that win the match (1.3; scoring's target). */
  target = 30;
  /** A fixed falta envido (15.8: 6 in a duel inside a match with partners); 0: the
   * regular one, what the leader lacks (11.3); -1: what its winner lacks, a table's variant.
   * Set before the deal and kept by it. */
  falta = 0;
  /** A flor was sung (a table's variant, which the sim doesn't play): the envido is over. Set
   * before the deal and kept by it. */
  noEnvido = false;
  /** The match score when the hand was dealt. */
  readonly scores = new Int16Array(2);
  opener = 0;
  /** Cards dealt, seat x 3 + i. */
  readonly dealt = new Int8Array(6);
  /** Cards still in hand (-1 once played), seat x 3 + i. */
  readonly hand = new Int8Array(6);
  /** Cards played, round x 2 + k, and who played each. */
  readonly played = new Int8Array(6);
  readonly playedBy = new Int8Array(6);
  /** Cards played in the current round. */
  inRound = 0;
  /** Round winners (seat = team here), TIE for a tie. */
  readonly results = new Int8Array(3);
  rounds = 0;
  turn = 0;
  phase = PLAYING;

  /** Envido calls sung (E, R, F), their count and their base-4 code. */
  readonly envidoCalls = new Int8Array(4);
  envidoLen = 0;
  envidoCode = 0;
  envidoPending = NOBODY; // the chanter of an envido waiting for an answer
  trucoPending = NOBODY; // the chanter of a truco waiting for an answer
  trucoLevel = 0; // truco calls made
  trucoAccepted = 0; // truco calls accepted
  trucoHolder = NOBODY; // the team allowed to raise (12.1)

  /** The envido once settled: whether it was accepted, the team that scored and the points. */
  envidoDone = false;
  envidoAccepted = false;
  envidoTeam = NOBODY;
  envidoPoints = 0;
  /** What each seat said aloud when the envido was accepted; -1 = "son buenas" or silent (11.5). */
  readonly said = new Int8Array(2);

  readonly points = new Int16Array(2);
  /** The team that won the truco part of the hand (or the deck). */
  winner = NOBODY;
  /** A team reached the target during this hand (11.10). */
  matchPoint = false;

  /** Every move, `seat << 6 | action`, in order. */
  readonly log = new Int8Array(32);
  logLen = 0;

  /** Deals `cards` (seat 0's three, then seat 1's) with `hand` to start, at `scores`. */
  deal(
    cards: ArrayLike<number>,
    opener: number,
    score0: number,
    score1: number,
    target = 30,
  ): this {
    this.target = target;
    this.scores[0] = score0;
    this.scores[1] = score1;
    this.opener = opener;
    for (let i = 0; i < 6; i++) {
      this.dealt[i] = cards[i];
      this.hand[i] = cards[i];
    }
    this.inRound = 0;
    this.rounds = 0;
    this.turn = opener;
    this.phase = PLAYING;
    this.envidoLen = 0;
    this.envidoCode = 0;
    this.envidoPending = NOBODY;
    this.trucoPending = NOBODY;
    this.trucoLevel = 0;
    this.trucoAccepted = 0;
    this.trucoHolder = NOBODY;
    this.envidoDone = false;
    this.envidoAccepted = false;
    this.envidoTeam = NOBODY;
    this.envidoPoints = 0;
    this.said[0] = -1;
    this.said[1] = -1;
    this.points[0] = 0;
    this.points[1] = 0;
    this.winner = NOBODY;
    this.matchPoint = false;
    this.logLen = 0;
    return this;
  }

  copyFrom(o: Duel): this {
    this.target = o.target;
    this.falta = o.falta;
    this.noEnvido = o.noEnvido;
    this.scores.set(o.scores);
    this.opener = o.opener;
    this.dealt.set(o.dealt);
    this.hand.set(o.hand);
    this.played.set(o.played);
    this.playedBy.set(o.playedBy);
    this.inRound = o.inRound;
    this.results.set(o.results);
    this.rounds = o.rounds;
    this.turn = o.turn;
    this.phase = o.phase;
    this.envidoCalls.set(o.envidoCalls);
    this.envidoLen = o.envidoLen;
    this.envidoCode = o.envidoCode;
    this.envidoPending = o.envidoPending;
    this.trucoPending = o.trucoPending;
    this.trucoLevel = o.trucoLevel;
    this.trucoAccepted = o.trucoAccepted;
    this.trucoHolder = o.trucoHolder;
    this.envidoDone = o.envidoDone;
    this.envidoAccepted = o.envidoAccepted;
    this.envidoTeam = o.envidoTeam;
    this.envidoPoints = o.envidoPoints;
    this.said.set(o.said);
    this.points.set(o.points);
    this.winner = o.winner;
    this.matchPoint = o.matchPoint;
    this.log.set(o.log);
    this.logLen = o.logLen;
    return this;
  }

  get finished(): boolean {
    return this.phase === FINISHED;
  }

  /** The seat the game waits for, or NOBODY once the hand is over. */
  get toAct(): number {
    if (this.phase === PLAYING) return this.turn;
    if (this.phase === ANSWERING) return 1 - this.answerableChanter();
    return NOBODY;
  }

  /** The call to answer now: a pending envido goes first (11.11, 13.6). */
  answerableChanter(): number {
    return this.envidoPending !== NOBODY ? this.envidoPending : this.trucoPending;
  }

  /** Whether the call to answer now is an envido. */
  answeringEnvido(): boolean {
    return this.phase === ANSWERING && this.envidoPending !== NOBODY;
  }

  liveScore(team: number): number {
    return this.scores[team] + this.points[team];
  }

  /** Envido can be sung in the first round, before any truco is accepted (11.2). */
  envidoOpen(): boolean {
    return !this.noEnvido && this.envidoLen === 0 && this.rounds === 0 && this.trucoAccepted === 0;
  }

  canCallEnvido(call: number): boolean {
    return this.envidoLen < 4 && VALID[this.envidoCode * 4 + call + 1] === 1;
  }

  /** Writes the legal moves of the seat to act into `out`; returns how many. */
  legal(out: { [i: number]: number }): number {
    const seat = this.toAct;
    if (seat === NOBODY) return 0;
    let n = 0;
    if (this.phase === PLAYING) {
      for (let i = seat * 3; i < seat * 3 + 3; i++) if (this.hand[i] >= 0) out[n++] = this.hand[i];
      if (this.envidoOpen()) n = this.envidoMoves(out, n);
      if ((this.trucoLevel === 0 || this.trucoHolder === seat) && this.trucoLevel < 3) {
        out[n++] = A.TRUCO + this.trucoLevel; // only the team holding the right raises (12.1)
      }
    } else {
      out[n++] = A.QUIERO;
      out[n++] = A.NO_QUIERO;
      if (this.envidoPending !== NOBODY) n = this.envidoMoves(out, n);
      else {
        if (this.trucoLevel < 3) out[n++] = A.TRUCO + this.trucoLevel;
        if (this.envidoOpen()) n = this.envidoMoves(out, n); // envido first (13.6)
      }
    }
    out[n++] = A.DECK;
    return n;
  }

  private envidoMoves(out: { [i: number]: number }, n: number): number {
    for (let c = E; c <= F; c++) if (this.canCallEnvido(c)) out[n++] = A.ENVIDO + c;
    return n;
  }

  /** Applies a legal move of the seat to act (unchecked: see `legal`). */
  apply(action: number): void {
    const seat = this.toAct;
    this.log[this.logLen++] = (seat << 6) | action;
    if (action < A.ENVIDO) this.play(seat, action);
    else if (action <= A.FALTA_ENVIDO) this.singEnvido(seat, action - A.ENVIDO);
    else if (action <= A.VALE_CUATRO) this.singTruco(seat, action - A.TRUCO + 1);
    else if (action === A.QUIERO) {
      if (this.envidoPending !== NOBODY) {
        this.envidoPending = NOBODY;
        this.resolveEnvido(true, NOBODY);
      } else {
        this.trucoPending = NOBODY;
        this.trucoAccepted = this.trucoLevel;
        this.trucoHolder = seat;
      }
    } else if (action === A.NO_QUIERO) {
      if (this.envidoPending !== NOBODY) {
        const chanter = this.envidoPending;
        this.envidoPending = NOBODY;
        this.resolveEnvido(false, chanter);
      } else {
        const chanter = this.trucoPending;
        this.trucoPending = NOBODY;
        this.finish(chanter);
      }
    } else this.fold(seat);
    if (this.phase !== FINISHED) {
      this.phase =
        this.envidoPending !== NOBODY || this.trucoPending !== NOBODY ? ANSWERING : PLAYING;
    }
  }

  private play(seat: number, card: number): void {
    for (let i = seat * 3; i < seat * 3 + 3; i++) {
      if (this.hand[i] === card) {
        this.hand[i] = -1;
        break;
      }
    }
    const at = this.rounds * 2 + this.inRound++;
    this.played[at] = card;
    this.playedBy[at] = seat;
    if (this.inRound < 2) this.turn = 1 - seat;
    else this.closeRound();
  }

  /** The higher card wins the round; equal ranks are tie (7.2). */
  private closeRound(): void {
    const at = this.rounds * 2;
    const a = RANK[this.played[at]];
    const b = RANK[this.played[at + 1]];
    const winner = a === b ? TIE : a > b ? this.playedBy[at] : this.playedBy[at + 1];
    this.results[this.rounds++] = winner;
    this.inRound = 0;
    const decided = this.handWinner();
    if (decided !== NOBODY) {
      this.finish(decided);
      return;
    }
    this.turn = winner === TIE ? this.opener : winner; // after a tie the hand starts (7.6)
  }

  /** The hand's winner from the round results, or NOBODY while undecided (7.6). */
  private handWinner(): number {
    const r = this.results;
    if (this.rounds >= 2) {
      if (r[0] === TIE && r[1] !== TIE) return r[1];
      if (r[0] !== TIE && (r[1] === TIE || r[1] === r[0])) return r[0];
    }
    if (this.rounds === 3) {
      if (r[2] === TIE) return r[0] !== TIE ? r[0] : this.opener;
      return r[2];
    }
    return NOBODY;
  }

  private singEnvido(seat: number, call: number): void {
    this.envidoPending = seat; // a raise answers the previous call
    this.envidoCalls[this.envidoLen++] = call;
    this.envidoCode = this.envidoCode * 4 + call + 1;
  }

  private singTruco(seat: number, level: number): void {
    if (this.trucoPending !== NOBODY && this.trucoPending !== seat) {
      // Raising as an answer accepts the previous level.
      this.trucoAccepted = this.trucoLevel;
      this.trucoHolder = seat;
    }
    this.trucoPending = seat;
    this.trucoLevel = level;
  }

  /** Envido and real envido sum; falta envido is what the leader lacks, or what the winner
   * lacks while both are in the lower half (Annex B.2, 11.3). */
  envidoValue(accepted: boolean, team: number): number {
    const len = this.envidoLen;
    if (!accepted) {
      if (len === 1) return 1;
      return this.envidoQuiero(len - 1, team); // what was on the table before the last call (B.3)
    }
    return this.envidoQuiero(len, team);
  }

  private envidoQuiero(len: number, team: number): number {
    if (this.envidoCalls[len - 1] === F) {
      if (this.falta > 0) return this.falta;
      if (this.falta < 0) return this.target - this.liveScore(team);
      const s0 = this.liveScore(0);
      const s1 = this.liveScore(1);
      const top = s0 > s1 ? s0 : s1;
      if (top <= this.target >> 1) return this.target - this.liveScore(team);
      return this.target - top;
    }
    let sum = 0;
    for (let i = 0; i < len; i++) sum += ENVIDO_VALUE[this.envidoCalls[i]];
    return sum;
  }

  private resolveEnvido(accepted: boolean, chanter: number): void {
    let team = chanter;
    if (accepted) {
      // Said from the opener: the hand says theirs; the last to play says theirs only if it wins,
      // else "son buenas" (11.4-11.6). A tie goes to the opener.
      const m = this.opener;
      const tm = this.tallyOf(m);
      const tp = this.tallyOf(1 - m);
      this.said[m] = tm;
      team = tp > tm ? 1 - m : m;
      if (team !== m) this.said[1 - m] = tp;
    }
    const points = this.envidoValue(accepted, team);
    this.envidoDone = true;
    this.envidoAccepted = accepted;
    this.envidoTeam = team;
    this.envidoPoints = points;
    this.award(team, points);
  }

  tallyOf(seat: number): number {
    const d = this.dealt;
    return tally(d[seat * 3], d[seat * 3 + 1], d[seat * 3 + 2]);
  }

  /** Fold: pending calls count as not accepted (8.5). */
  private fold(seat: number): void {
    const rival = 1 - seat;
    if (this.envidoPending === rival) {
      this.envidoPending = NOBODY;
      this.resolveEnvido(false, rival);
    }
    this.envidoPending = NOBODY;
    this.trucoPending = NOBODY;
    if (this.phase !== FINISHED) this.finish(rival);
  }

  /** The truco part goes to `team`: what was accepted, or 1 (12.2). */
  private finish(team: number): void {
    this.winner = team;
    this.phase = FINISHED;
    this.envidoPending = NOBODY;
    this.trucoPending = NOBODY;
    this.award(team, this.trucoAccepted + 1);
  }

  private award(team: number, points: number): void {
    this.points[team] += points;
    if (this.liveScore(team) >= this.target) {
      // The match ends right away; pending calls have no effect (11.10).
      this.matchPoint = true;
      this.phase = FINISHED;
      this.envidoPending = NOBODY;
      this.trucoPending = NOBODY;
    }
  }
}
