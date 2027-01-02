/**
 * One full table hand with partners, strict mode: two against two (pairs, 4 seats) or three
 * against three (full table, 6 seats). A port of `backend/app/truco/hand.py`'s `Contest` for the
 * team bots, kept equal to it by the golden games (`golden/pairs.jsonl`,
 * `golden/full_table.jsonl`, `teamTable.test.ts`). The Python engine is the spec.
 *
 * Seats go around the table to the right (seat + 1); team = seat % 2. Strict mode: only the
 * seat the game waits for acts; every call is in turn and blocks play until a rival answers
 * (the first active rival after the chanter, 10.1, 13.2); envido is resolved from the real
 * tallies, said from the opener (11.4-11.6); only the team holding the truco raises
 * (12.1). One player folding is not the team's answer (8.5); folding as a team
 * takes the whole team out. A signal is a free move, once per turn: each partner across the
 * table notices it with chance `noticeP`, each rival across it with `leakQ` (14.4), and whoever
 * notices it misreads it as one of the other seven with chance `errorE` (a transmission error).
 *
 * Like `Duel`, everything lives in typed arrays allocated once: `copyFrom` is a cheap snapshot.
 * The short arrays are views of one buffer, so that it copies them all as a few words: the bots'
 * training spends its time on copies.
 */

import * as A from "./actions.ts";
import { RANK, tally } from "./cards.ts";
import type { Rng } from "./rng.ts";

export const PLAYING = 0;
export const ANSWERING = 1;
export const FINISHED = 2;
export const TIE = 2;
export const NOBODY = -1;

/** Moves past the duel's: the whole team folding, and the eight signals (Annex C.2). */
export const TEAM_FOLD = 49;
export const SIGNAL = 50;
/** Room for the signals noticed in one hand. */
const MAX_SEEN = 1024;
export const SIGNALS = 8;
export const TEAM_TABLE_ACTIONS = SIGNAL + SIGNALS;
/** Most legal moves at once: 3 cards, 3 envidos, truco, deck, team fold, 8 signals. */
export const TEAM_TABLE_MAX_LEGAL = 20;
/** Most moves in a hand (every call, card and signal). */
const MAX_LOG = 1024; // every move and signal of a hand

const E = 0;
const R = 1;
const F = 2;
const ENVIDO_VALUE = [2, 3, 0];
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

export function isSignal(action: number): boolean {
  return action >= SIGNAL && action < SIGNAL + SIGNALS;
}

/** Bytes of the short arrays of a `TeamTable`, whole words. */
const SMALL = 104;

export class TeamTable {
  /** Where the short arrays live, and the same as words. */
  private readonly small = new ArrayBuffer(SMALL);
  private readonly words = new Int32Array(this.small);

  players = 4;
  target = 30;
  /** As in `Duel`: the table's falta envido, and whether a flor ended the envido. */
  falta = 0;
  noEnvido = false;
  readonly scores = new Int16Array(this.small, 0, 2);
  opener = 0;
  noticeP = 0.8;
  leakQ = 0.15;
  errorE = 0;
  /** Signals: who notices is drawn from this, unless `forceSeen` (a seat bitmask) is set. */
  rng: Rng | null = null;
  forceSeen = -1;

  readonly dealt = new Int8Array(this.small, 8, 18);
  readonly hand = new Int8Array(this.small, 26, 18);
  /** Seats still in the hand, as a bitmask. */
  active = 0;
  /** Every card played: `played[i]` by `playedBy[i]`; round r starts at `roundStart[r]`. */
  readonly played = new Int8Array(this.small, 44, 18);
  readonly playedBy = new Int8Array(this.small, 62, 18);
  nPlayed = 0;
  readonly roundStart = new Int8Array(this.small, 80, 4);
  /** Who played in the current round, a bitmask. */
  roundMask = 0;
  readonly results = new Int8Array(this.small, 84, 3);
  rounds = 0;
  turn = 0;
  phase = PLAYING;

  readonly envidoCalls = new Int8Array(this.small, 87, 4);
  envidoLen = 0;
  envidoCode = 0;
  envidoPending = NOBODY; // the chanter of an envido waiting for an answer
  trucoPending = NOBODY;
  trucoLevel = 0;
  trucoAccepted = 0;
  trucoHolder = NOBODY; // the team allowed to raise (12.1)

  envidoDone = false;
  envidoAccepted = false;
  envidoTeam = NOBODY;
  envidoPoints = 0;
  /** What each seat said aloud when the envido was accepted; -1 = "son buenas" or silent. */
  readonly said = new Int8Array(this.small, 91, 6);

  readonly points = new Int16Array(this.small, 4, 2);
  winner = NOBODY;
  matchPoint = false;
  /** Signals each seat made since the last move of the game (`signalsPerTurn` each). */
  readonly signals = new Int8Array(this.small, 97, 6);
  signalsPerTurn = 3;
  /** Active players may make signals while another is to act (`signalFrom`). */
  offTurn = false;

  /** Signals each seat noticed: `seenBy[k]` saw seat `seenSeat[k]` make signal `seenSignal[k]` in
   * round `seenRound[k]`. */
  readonly seenBy = new Int8Array(MAX_SEEN);
  readonly seenSeat = new Int8Array(MAX_SEEN);
  readonly seenSignal = new Int8Array(MAX_SEEN);
  readonly seenRound = new Int8Array(MAX_SEEN);
  nSeen = 0;

  readonly log = new Int16Array(MAX_LOG);
  logLen = 0;

  /** Deals `cards` (three per seat, seat 0 first) to `players` seats, `hand` first. */
  deal(
    cards: ArrayLike<number>,
    players: number,
    opener: number,
    score0: number,
    score1: number,
    target = 30,
  ): this {
    this.players = players;
    this.target = target;
    this.scores[0] = score0;
    this.scores[1] = score1;
    this.opener = opener;
    for (let i = 0; i < players * 3; i++) {
      this.dealt[i] = cards[i];
      this.hand[i] = cards[i];
    }
    this.active = (1 << players) - 1;
    this.nPlayed = 0;
    this.roundStart[0] = 0;
    this.roundMask = 0;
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
    this.said.fill(-1);
    this.points[0] = 0;
    this.points[1] = 0;
    this.winner = NOBODY;
    this.matchPoint = false;
    this.signals.fill(0);
    this.nSeen = 0;
    this.logLen = 0;
    this.forceSeen = -1;
    return this;
  }

  copyFrom(o: TeamTable): this {
    this.players = o.players;
    this.target = o.target;
    this.falta = o.falta;
    this.noEnvido = o.noEnvido;
    this.opener = o.opener;
    this.noticeP = o.noticeP;
    this.leakQ = o.leakQ;
    this.errorE = o.errorE;
    this.rng = o.rng;
    this.forceSeen = o.forceSeen;
    this.active = o.active;
    this.nPlayed = o.nPlayed;
    this.roundMask = o.roundMask;
    this.rounds = o.rounds;
    this.turn = o.turn;
    this.phase = o.phase;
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
    this.winner = o.winner;
    this.matchPoint = o.matchPoint;
    const { words } = this;
    for (let i = 0; i < words.length; i++) words[i] = o.words[i];
    // Only what was written: the signal buffers are long. One by one: there are few.
    for (let k = 0; k < o.nSeen; k++) {
      this.seenBy[k] = o.seenBy[k];
      this.seenSeat[k] = o.seenSeat[k];
      this.seenSignal[k] = o.seenSignal[k];
      this.seenRound[k] = o.seenRound[k];
    }
    this.nSeen = o.nSeen;
    for (let i = 0; i < o.logLen; i++) this.log[i] = o.log[i];
    this.logLen = o.logLen;
    this.signalsPerTurn = o.signalsPerTurn;
    this.offTurn = o.offTurn;
    return this;
  }

  get finished(): boolean {
    return this.phase === FINISHED;
  }

  isActive(seat: number): boolean {
    return (this.active & (1 << seat)) !== 0;
  }

  /** The call to answer now: a pending envido goes first (11.11, 13.6). */
  answerableChanter(): number {
    return this.envidoPending !== NOBODY ? this.envidoPending : this.trucoPending;
  }

  /** The first active rival after `chanter`, who answers (10.1). */
  answer(chanter: number): number {
    const n = this.players;
    for (let k = 1; k < n; k++) {
      const s = (chanter + k) % n;
      if (this.isActive(s) && (s & 1) !== (chanter & 1)) return s;
    }
    return NOBODY;
  }

  get toAct(): number {
    if (this.phase === PLAYING) return this.turn;
    if (this.phase === ANSWERING) return this.answer(this.answerableChanter());
    return NOBODY;
  }

  liveScore(team: number): number {
    return this.scores[team] + this.points[team];
  }

  envidoOpen(): boolean {
    return !this.noEnvido && this.envidoLen === 0 && this.rounds === 0 && this.trucoAccepted === 0;
  }

  canCallEnvido(call: number): boolean {
    return this.envidoLen < 4 && VALID[this.envidoCode * 4 + call + 1] === 1;
  }

  /** The cards of `seat` still in hand, written to `out`; returns how many. */
  cardsOf(seat: number, out: { [i: number]: number }): number {
    let n = 0;
    for (let i = seat * 3; i < seat * 3 + 3; i++) if (this.hand[i] >= 0) out[n++] = this.hand[i];
    return n;
  }

  /** Writes the legal moves of the seat to act into `out`; returns how many. */
  legal(out: { [i: number]: number }): number {
    const seat = this.toAct;
    if (seat === NOBODY) return 0;
    let n = 0;
    if (this.phase === PLAYING) {
      n = this.cardsOf(seat, out);
      if (this.envidoOpen()) n = this.envidoMoves(out, n);
      if ((this.trucoLevel === 0 || this.trucoHolder === (seat & 1)) && this.trucoLevel < 3) {
        out[n++] = A.TRUCO + this.trucoLevel;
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
    out[n++] = TEAM_FOLD;
    if (this.canSignal(seat)) for (let s = 0; s < SIGNALS; s++) out[n++] = SIGNAL + s;
    return n;
  }

  /** Whether the seat to act has no signals left this turn. */
  get signalled(): boolean {
    return !this.canSignal(this.toAct);
  }

  canSignal(seat: number): boolean {
    return this.signals[seat] < this.signalsPerTurn;
  }

  /** With `offTurn`: whether `seat`, not the one to act, may make a signal now (engine:
   * `actions_for` with `signals_off_turn`). */
  canSignalOffTurn(seat: number): boolean {
    return (
      this.offTurn &&
      seat !== this.toAct &&
      this.phase !== FINISHED &&
      this.isActive(seat) &&
      this.canSignal(seat)
    );
  }

  /** A signal from `seat` while another is to act (unchecked: see `canSignalOffTurn`). */
  signalFrom(seat: number, signal: number): void {
    this.log[this.logLen++] = (seat << 6) | (SIGNAL + signal);
    this.signal(seat, signal);
  }

  private envidoMoves(out: { [i: number]: number }, n: number): number {
    for (let c = E; c <= F; c++) if (this.canCallEnvido(c)) out[n++] = A.ENVIDO + c;
    return n;
  }

  /** Applies a legal move of the seat to act (unchecked: see `legal`). */
  apply(action: number): void {
    const seat = this.toAct;
    this.log[this.logLen++] = (seat << 6) | action;
    if (isSignal(action)) {
      this.signal(seat, action - SIGNAL);
      return;
    }
    this.signals.fill(0);
    const team = seat & 1;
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
        this.trucoHolder = team;
      }
    } else if (action === A.NO_QUIERO) {
      if (this.envidoPending !== NOBODY) {
        const chanter = this.envidoPending;
        this.envidoPending = NOBODY;
        this.resolveEnvido(false, chanter);
      } else {
        const chanter = this.trucoPending;
        this.trucoPending = NOBODY;
        this.finish(chanter & 1);
      }
    } else if (action === A.DECK) {
      this.active &= ~(1 << seat);
      if (!this.teamActive(team)) this.fold(team);
    } else {
      for (let s = team; s < this.players; s += 2) this.active &= ~(1 << s);
      this.fold(team);
    }
    if (this.phase !== FINISHED) {
      this.phase =
        this.envidoPending !== NOBODY || this.trucoPending !== NOBODY ? ANSWERING : PLAYING;
      // The player in turn left the hand: once nothing blocks, the next one plays.
      if (this.phase === PLAYING && !this.isActive(this.turn)) this.advance();
    }
  }

  private teamActive(team: number): boolean {
    for (let s = team; s < this.players; s += 2) if (this.isActive(s)) return true;
    return false;
  }

  private signal(seat: number, signal: number): void {
    this.signals[seat]++;
    const half = this.players >> 1;
    const mySide = (seat / half) | 0;
    for (let i = 0; i < this.players; i++) {
      // In play order from the opener, as the engine draws its chances.
      const o = (this.opener + i) % this.players;
      if (o === seat || ((o / half) | 0) === mySide) continue;
      let seen: boolean;
      if (this.forceSeen >= 0) seen = (this.forceSeen & (1 << o)) !== 0;
      else seen = this.rng!.next() < ((o & 1) === (seat & 1) ? this.noticeP : this.leakQ);
      if (seen) {
        const k = this.nSeen++;
        this.seenBy[k] = o;
        this.seenSeat[k] = seat;
        // A misread: one of the other signals. No draw when errorE is 0, as in the engine.
        const misread = this.errorE > 0 && this.forceSeen < 0 && this.rng!.next() < this.errorE;
        this.seenSignal[k] = misread ? (signal + 1 + this.rng!.int(SIGNALS - 1)) % SIGNALS : signal;
        this.seenRound[k] = this.rounds;
      }
    }
    this.forceSeen = -1;
  }

  private play(seat: number, card: number): void {
    for (let i = seat * 3; i < seat * 3 + 3; i++) {
      if (this.hand[i] === card) {
        this.hand[i] = -1;
        break;
      }
    }
    this.played[this.nPlayed] = card;
    this.playedBy[this.nPlayed++] = seat;
    this.roundMask |= 1 << seat;
    this.advance();
  }

  /** The next active seat that hasn't played this round plays; else the round closes. */
  private advance(): void {
    const n = this.players;
    for (let k = 1; k < n; k++) {
      const s = (this.turn + k) % n;
      if (this.isActive(s) && (this.roundMask & (1 << s)) === 0) {
        this.turn = s;
        return;
      }
    }
    this.closeRound();
  }

  /** The highest card wins the round for its team; rivals tied on it make a tie, and the
   * first of the top cards starts the next round (7.2, 7.3). */
  private closeRound(): void {
    const from = this.roundStart[this.rounds];
    let best = -1;
    for (let i = from; i < this.nPlayed; i++)
      if (RANK[this.played[i]] > best) best = RANK[this.played[i]];
    let starter = NOBODY;
    let teams = 0;
    for (let i = from; i < this.nPlayed; i++) {
      if (RANK[this.played[i]] !== best) continue;
      if (starter === NOBODY) starter = this.playedBy[i];
      teams |= 1 << (this.playedBy[i] & 1);
    }
    const winner = teams === 3 ? TIE : teams === 1 ? 0 : 1;
    this.results[this.rounds++] = winner;
    this.roundStart[this.rounds] = this.nPlayed;
    this.roundMask = 0;
    const decided = this.handWinner();
    if (decided !== NOBODY) {
      this.finish(decided);
      return;
    }
    // After a tie the hand starts (7.6); an inactive starter passes to their right (7.4).
    let next = winner === TIE ? this.opener : starter;
    if (!this.isActive(next)) {
      for (let k = 1; k < this.players; k++) {
        const s = (next + k) % this.players;
        if (this.isActive(s)) {
          next = s;
          break;
        }
      }
    }
    this.turn = next;
  }

  private handWinner(): number {
    const r = this.results;
    if (this.rounds >= 2) {
      if (r[0] === TIE && r[1] !== TIE) return r[1];
      if (r[0] !== TIE && (r[1] === TIE || r[1] === r[0])) return r[0];
    }
    if (this.rounds === 3) {
      if (r[2] === TIE) return r[0] !== TIE ? r[0] : this.opener & 1;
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
    if (this.trucoPending !== NOBODY && (this.trucoPending & 1) !== (seat & 1)) {
      // Raising as an answer accepts the previous level.
      this.trucoAccepted = this.trucoLevel;
      this.trucoHolder = seat & 1;
    }
    this.trucoPending = seat;
    this.trucoLevel = level;
  }

  envidoValue(accepted: boolean, team: number): number {
    const len = this.envidoLen;
    if (!accepted) {
      if (len === 1) return 1;
      return this.envidoQuiero(len - 1, team);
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

  tallyOf(seat: number): number {
    const d = this.dealt;
    return tally(d[seat * 3], d[seat * 3 + 1], d[seat * 3 + 2]);
  }

  /** From the opener among the active seats: the first says theirs; a seat whose team
   * is behind says theirs if it beats the best so far (a tie goes to whoever is closer to the
   * hand), else "son buenas"; round again until nobody behind is left (11.4-11.6). */
  private resolveEnvido(accepted: boolean, chanter: number): void {
    let team = chanter & 1;
    if (accepted) {
      const n = this.players;
      const order: number[] = [];
      for (let i = 0; i < n; i++) {
        const s = (this.opener + i) % n;
        if (this.isActive(s)) order.push(s);
      }
      const t = order.map((s) => this.tallyOf(s));
      const spoke = new Uint8Array(order.length);
      let best = 0;
      this.said[order[0]] = t[0];
      spoke[0] = 1;
      let again = true;
      while (again) {
        again = false;
        for (let i = 0; i < order.length; i++) {
          if (spoke[i] || (order[i] & 1) === (order[best] & 1)) continue;
          again = true;
          spoke[i] = 1;
          // A tie goes to whoever is closer to the opener (11.6).
          if (t[i] > t[best] || (t[i] === t[best] && i < best)) {
            this.said[order[i]] = t[i];
            best = i;
          }
        }
      }
      team = order[best] & 1;
    }
    const points = this.envidoValue(accepted, team);
    this.envidoDone = true;
    this.envidoAccepted = accepted;
    this.envidoTeam = team;
    this.envidoPoints = points;
    this.award(team, points);
  }

  /** A whole team left: pending calls count as not accepted (8.5, 15.7). */
  private fold(team: number): void {
    if (this.envidoPending !== NOBODY && (this.envidoPending & 1) !== team) {
      const chanter = this.envidoPending;
      this.envidoPending = NOBODY;
      this.resolveEnvido(false, chanter);
    }
    this.envidoPending = NOBODY;
    this.trucoPending = NOBODY;
    if (this.phase !== FINISHED) this.finish(1 - team);
  }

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
      this.matchPoint = true;
      this.phase = FINISHED;
      this.envidoPending = NOBODY;
      this.trucoPending = NOBODY;
    }
  }
}

/** A match with partners (pairs or full table format, every full table hand), strict mode:
 * hands dealt until a team reaches the target (1.3-1.5, 5.5-5.7). */
export class TeamTableMatch {
  readonly score = new Int16Array(2);
  readonly teamTable = new TeamTable();
  readonly players: number;
  readonly target: number;
  dealer = 0;
  hands = 0;
  winner = NOBODY;
  private readonly deck = new Int8Array(40);
  private readonly cards = new Int8Array(18);

  constructor(players: number, target = 30, dealer = 0) {
    this.players = players;
    this.target = target;
    this.dealer = dealer;
    for (let i = 0; i < 40; i++) this.deck[i] = i;
  }

  get finished(): boolean {
    return this.winner !== NOBODY;
  }

  /** The dealer's right leads (2, 5.5). */
  get opener(): number {
    return (this.dealer + 1) % this.players;
  }

  /** Deals from a shuffle by `rng` (one card at a time from the opener, 5.5), or the given
   * cards (three per seat, seat 0 first). Signals are drawn from `rng` too. */
  deal(rng: Rng | null, cards?: ArrayLike<number>): TeamTable {
    let hand: ArrayLike<number> = cards ?? this.cards;
    if (!cards) {
      rng!.shuffle(this.deck);
      const n = this.players;
      for (let r = 0; r < 3; r++) {
        for (let i = 0; i < n; i++)
          this.cards[((this.opener + i) % n) * 3 + r] = this.deck[r * n + i];
      }
      hand = this.cards;
    }
    const m = this.teamTable.deal(
      hand,
      this.players,
      this.opener,
      this.score[0],
      this.score[1],
      this.target,
    );
    m.rng = rng;
    return m;
  }

  /** Scores the finished hand, capped at the target (1.5); the deal passes right (5.7). */
  close(): void {
    const m = this.teamTable;
    for (let t = 0; t < 2; t++) this.score[t] = Math.min(this.target, this.score[t] + m.points[t]);
    this.hands++;
    this.dealer = (this.dealer + 1) % this.players;
    for (let t = 0; t < 2; t++) if (this.score[t] >= this.target) this.winner = t;
  }
}
