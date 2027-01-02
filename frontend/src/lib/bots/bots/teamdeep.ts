/**
 * The `team-deep` family: the 1 v 1 champion's net (`deep.ts`) for one seat of a full table hand
 * with partners. The same two layers and moves; what changes is what it reads, a
 * `TeamObservation`: every card played by seat, every call by seat and round, the tallies said
 * and the signals this seat noticed. Trained by `lab/teamDeep.ts`, a net per format.
 *
 * - Seats are read from mine around the table: 1 is the rival to my right, 2 my partner, and
 *   so on (even: my team), so the net plays every seat alike.
 * - It makes the signals of a signal layer (`layer`, "live" by default: official and true, 14.4)
 *   and decides everything else itself: the layer never picks its card nor its strength.
 * - It never says it folds, alone or as a team: a no quiero loses no more, and the others
 *   in its team may be people.
 * - With `share` it plays for a whole team that sees all of its own cards: it also reads its
 *   partners' cards and tallies (`readMates`), and makes no signals, having nobody to tell. Without
 *   it, its partners' cards are only what their signals say. Two kinds of bot, trained apart
 *   (docs/adr/2026-12-28-two-kinds-of-team-champion.md).
 * - Its weaker levels are in `teambeginner.ts`.
 */

import * as A from "../sim/actions.ts";
import { RANK } from "../sim/cards.ts";
import { ANSWERING, isSignal, TeamTable, NOBODY, TIE } from "../sim/teamTable.ts";
import type { Rng } from "../sim/rng.ts";
import type { Params } from "./bot.ts";
import { DeepNet, DECK, MOVES, NO_QUIERO, SLOTS, Sparse, type Shape } from "./deep.ts";
import {
  GOOD_ENVIDO,
  layerOf,
  registerTeam,
  SIGNAL_RANK,
  sureEnvido,
  surelyWon,
  type SignalLayer,
  type TeamBot,
  type TeamObservation,
} from "./team.ts";

const RANKS = 14;
const SCORES = 31;
const TALLIES = 34;
const SEATS = 6;
/** Envido ... no quiero, me voy, nos vamos. */
const CALLS = 10;
const SIGNALS = 8;
const SUMMARY = 50;
const HABITS = 14;
const HAND = SUMMARY + HABITS;
const PLAYED = HAND + SLOTS * RANKS;
const LACKS = PLAYED + 3 * SEATS * RANKS;
const TALLY = LACKS + 2 * SCORES;
const SAID = TALLY + TALLIES;
const SPOKEN = SAID + 2 * TALLIES;
const SHOWN = SPOKEN + 3 * SEATS * CALLS;
export const TEAM_INPUTS = SHOWN + SEATS * SIGNALS;
/** What `share` adds: each partner's cards in hand, the best tally among them, a summary. */
const MATES = 2;
const MATE_SUMMARY = 9;
const MATE_TALLY = TEAM_INPUTS + MATES * SLOTS * RANKS;
const MATE_SUM = MATE_TALLY + TALLIES;
export const SHARED_INPUTS = MATE_SUM + MATE_SUMMARY;

/** The move behind an action, or -1: signals and folding aren't this net's. */
export function moveOf(action: number): number {
  if (action < A.ENVIDO || action > A.NO_QUIERO) return -1;
  if (action <= A.FALTA_ENVIDO) return SLOTS + action - A.ENVIDO;
  if (action <= A.VALE_CUATRO) return SLOTS + 3;
  return action === A.QUIERO ? NO_QUIERO - 1 : NO_QUIERO;
}

/** The action behind a move. */
export function teamActionOf(obs: TeamObservation, move: number, slots: Int8Array): number {
  if (move < SLOTS) return slots[move];
  for (let i = 0; i < obs.nLegal; i++) if (moveOf(obs.legal[i]) === move) return obs.legal[i];
  return obs.legal[0];
}

/** The move that plays `action`, a card's being the first slot of its rank. */
export function moveFor(action: number, slots: Int8Array): number {
  if (action >= A.ENVIDO) return moveOf(action);
  for (let s = 0; s < SLOTS; s++) if (slots[s] >= 0 && RANK[slots[s]] === RANK[action]) return s;
  return -1;
}

function sortSlots(obs: TeamObservation, slots: Int8Array): void {
  slots.fill(-1);
  const n = obs.myCards(slots);
  for (let i = 1; i < n; i++)
    for (let j = i; j > 0 && RANK[slots[j]] > RANK[slots[j - 1]]; j--) {
      const c = slots[j];
      slots[j] = slots[j - 1];
      slots[j - 1] = c;
    }
}

/** Fills `x` (all but the rivals' habits), the legal moves and the cards behind the first
 * three. */
export function readTeam(
  obs: TeamObservation,
  x: Sparse,
  mask: Uint8Array,
  slots: Int8Array,
): void {
  const m = obs.m;
  const n = m.players;
  const me = obs.seat;
  const us = me & 1;
  const from = (seat: number) => (seat - me + n) % n;
  x.n = 0;
  sortSlots(obs, slots);
  mask.fill(0);
  let cards = false;
  for (let i = 0; i < obs.nLegal; i++) {
    const a = obs.legal[i];
    if (a < A.ENVIDO) cards = true;
    else if (moveOf(a) >= 0) mask[moveOf(a)] = 1;
  }
  let inHand = 0;
  let sum = 0;
  for (let s = 0; s < SLOTS; s++) {
    if (slots[s] < 0) continue;
    const rank = RANK[slots[s]];
    inHand++;
    sum += rank;
    x.add(HAND + s * RANKS + rank - 1, 1);
    // Two cards of the same rank are the same move.
    if (cards && (s === 0 || rank !== RANK[slots[s - 1]])) mask[s] = 1;
  }

  // Every card played, by round and seat; the best on the table and whose it is.
  let table = 0;
  let holders = 0;
  for (let i = 0, r = 0; i < m.nPlayed; i++) {
    while (r < m.rounds && i >= m.roundStart[r + 1]) r++;
    const rank = RANK[m.played[i]];
    x.add(PLAYED + (r * SEATS + from(m.playedBy[i])) * RANKS + rank - 1, 1);
    if (r < m.rounds) continue;
    if (rank > table) holders = 0;
    if (rank >= table) holders |= 1 << (m.playedBy[i] & 1);
    table = Math.max(table, rank);
  }

  const lacks = (team: number) => Math.max(0, Math.min(SCORES - 1, m.target - m.liveScore(team)));
  x.add(LACKS + lacks(us), 1);
  x.add(LACKS + SCORES + lacks(1 - us), 1);
  const tally = obs.myTally();
  x.add(TALLY + tally, 1);
  // The best tally each team said aloud, mine apart.
  const said = [-1, -1];
  for (let s = 0; s < n; s++)
    if (s !== me) said[(s ^ me) & 1] = Math.max(said[(s ^ me) & 1], m.said[s]);
  for (let t = 0; t < 2; t++) if (said[t] >= 0) x.add(SAID + t * TALLIES + said[t], 1);

  // Who said what, by round. Said twice in one round (envido, envido) counts twice.
  for (let i = 0, k = 0, r = 0; i < m.logLen; i++) {
    const a = m.log[i] & 63;
    if (a < A.ENVIDO) k++;
    else if (!isSignal(a)) {
      while (r < m.rounds && r < 2 && k >= m.roundStart[r + 1]) r++;
      const at = SPOKEN + (r * SEATS + from(m.log[i] >> 6)) * CALLS + a - A.ENVIDO;
      let j = 0;
      while (j < x.n && x.at[j] !== at) j++;
      if (j < x.n) x.value[j] += 1;
      else x.add(at, 1);
    }
  }

  // The signals I noticed, while the card they show is still in hand.
  const shown = [0, 0];
  let marks = 0;
  for (let k = 0; k < obs.nSeen; k++) {
    const seat = obs.seenSeat[k];
    const signal = obs.seenSignal[k];
    if (!m.isActive(seat)) continue;
    if (signal !== GOOD_ENVIDO) {
      if (obs.playedRank(seat, SIGNAL_RANK[signal])) continue;
      const t = (seat ^ me) & 1;
      shown[t] = Math.max(shown[t], SIGNAL_RANK[signal]);
    }
    const at = from(seat) * SIGNALS + signal;
    // Seen twice, read once.
    const bit = 2 ** at;
    if (Math.floor(marks / bit) % 2) continue;
    marks += bit;
    x.add(SHOWN + at, 1);
  }

  let k = 0;
  const put = (v: number) => x.add(k++, v);
  put(1);
  put(m.envidoOpen() ? 1 : 0);
  put(tally / 33);
  put(m.liveScore(us) / 30);
  put(m.liveScore(1 - us) / 30);
  put(lacks(us) < 6 ? 1 : 0);
  put(lacks(1 - us) < 6 ? 1 : 0);
  const place = (me - m.opener + n) % n;
  for (let i = 0; i < SEATS; i++) put(i === place ? 1 : 0);
  for (let i = 0; i < 2; i++) {
    const res = i < m.rounds ? m.results[i] : -9;
    put(res === us ? 1 : 0);
    put(res === 1 - us ? 1 : 0);
    put(res === TIE ? 1 : 0);
  }
  put(table / RANKS);
  put(holders === 1 << us ? 1 : 0);
  put(holders === 3 ? 1 : 0);
  put(inHand ? RANK[slots[0]] / RANKS : 0);
  put(inHand ? sum / inHand / RANKS : 0);
  put(m.trucoLevel / 3);
  put(m.trucoAccepted / 3);
  put(m.trucoHolder === us ? 1 : 0);
  put(m.trucoHolder === 1 - us ? 1 : 0);
  const envido = m.phase === ANSWERING && m.envidoPending !== NOBODY;
  put(envido ? 1 : 0);
  put(m.trucoPending !== NOBODY ? 1 : 0);
  put(envido ? m.envidoValue(true, us) / 15 : 0);
  put(envido ? m.envidoValue(true, 1 - us) / 15 : 0);
  put(envido ? m.envidoValue(false, 1 - us) / 5 : 0);
  put(m.envidoDone ? 1 : 0);
  put(m.envidoDone && m.envidoTeam === us ? 1 : 0);
  put(m.envidoDone && m.envidoAccepted ? 1 : 0);
  // Whether losing what is at stake ends the match, for each side.
  put(m.trucoAccepted + 1 >= lacks(1 - us) ? 1 : 0);
  put(m.trucoAccepted + 1 >= lacks(us) ? 1 : 0);
  // Who is still to play this round, and who is still in the hand.
  const left = [0, 0];
  const active = [0, 0];
  for (let s = 0; s < n; s++) {
    if (s === me || !m.isActive(s)) continue;
    active[(s ^ me) & 1]++;
    if ((m.roundMask & (1 << s)) === 0) left[(s ^ me) & 1]++;
  }
  put(left[0] / 2);
  put(left[1] / 3);
  put(active[0] / 2);
  put(active[1] / 3);
  // My cards against the table's best.
  let beat = 0;
  let tie = 0;
  for (let s = 0; s < inHand; s++) {
    if (RANK[slots[s]] > table) beat++;
    else if (RANK[slots[s]] === table) tie = 1;
  }
  put(table ? 0 : 1);
  put(table ? beat / 3 : 0);
  put(table ? tie : 0);
  put(table && !beat ? 1 : 0);
  put(shown[0] / RANKS);
  put(shown[1] / RANKS);
  if (k > SUMMARY) throw new Error(`team-deep: ${k} summary inputs, room for ${SUMMARY}`);
}

const mateRanks = new Int8Array(SLOTS);

/** Adds what a team that sees all of its cards knows besides `readTeam`: each partner's cards
 * still in hand, from my right around the table, and how they stand against the table's best. */
export function readMates(obs: TeamObservation, x: Sparse): void {
  const m = obs.m;
  const n = m.players;
  const from = m.roundStart[m.rounds];
  let table = 0;
  for (let i = from; i < m.nPlayed; i++) table = Math.max(table, RANK[m.played[i]]);
  let tally = -1;
  let best = 0;
  let later = 0; // the best card of a partner who plays after me this round
  let beat = 0;
  let left = 0;
  let winners = 0;
  for (let k = 0; k < MATES; k++) {
    const seat = (obs.seat + 2 * (k + 1)) % n;
    if (seat === obs.seat || 2 * (k + 1) >= n || !m.isActive(seat)) continue;
    let cards = 0;
    for (let i = seat * 3; i < seat * 3 + 3; i++) {
      const c = obs.mateHand[i];
      if (c < 0) continue;
      let j = cards++;
      for (; j > 0 && mateRanks[j - 1] < RANK[c]; j--) mateRanks[j] = mateRanks[j - 1];
      mateRanks[j] = RANK[c];
    }
    for (let j = 0; j < cards; j++) {
      x.add(TEAM_INPUTS + (k * SLOTS + j) * RANKS + mateRanks[j] - 1, 1);
      if (mateRanks[j] >= 11) winners++;
    }
    const top = cards ? mateRanks[0] : 0;
    best = Math.max(best, top);
    if ((m.roundMask & (1 << seat)) === 0) {
      left++;
      later = Math.max(later, top);
      if (top > table) beat = 1;
    }
    tally = Math.max(tally, obs.mateTally[seat]);
  }
  if (tally >= 0) x.add(MATE_TALLY + tally, 1);
  const n0 = obs.myCards(mateRanks);
  let mine = 0;
  for (let i = 0; i < n0; i++) mine = Math.max(mine, RANK[mateRanks[i]]);
  const own = obs.myTally();
  let k = MATE_SUM;
  x.add(k++, best / RANKS);
  x.add(k++, Math.max(best, mine) / RANKS);
  x.add(k++, later / RANKS);
  x.add(k++, beat);
  x.add(k++, left && later > mine ? 1 : 0);
  x.add(k++, winners / 3);
  x.add(k++, Math.max(tally, 0) / 33);
  x.add(k++, Math.max(tally, own) / 33);
  x.add(k++, own >= tally ? 1 : 0);
}

/** How much of the recent habits each hand keeps, as `Memory`'s. */
const KEEP = 0.6;

/**
 * What the rival team did in the earlier hands of the match, the counts `Memory` (`rl.ts`)
 * keeps one against one, from this seat's own observations. A hand is added when the next one
 * starts, as of the last time this seat had to act.
 */
export class Habits {
  /** Off while a hand is played out in a replay: what happens there didn't happen. */
  live = true;
  private key = -1;
  private hands = 0;
  /** The hand on the table: truco, envido and raise sung, folds, my calls, whether their
   * truco was shown weak (-1: not shown), whether their envido was accepted and won. */
  private readonly now = new Float32Array(8);
  /** Totals of the same. */
  private readonly sum = new Float32Array(12);
  private readonly recent = new Float32Array(4);

  reset(): void {
    this.key = -1;
    this.hands = 0;
    this.sum.fill(0);
    this.recent.fill(0);
  }

  see(obs: TeamObservation): void {
    if (!this.live) return;
    const m = obs.m;
    const key = (m.scores[0] * 64 + m.scores[1]) * 8 + m.opener;
    if (this.key >= 0 && key !== this.key) this.commit();
    this.key = key;
    const now = this.now.fill(0);
    const us = obs.seat & 1;
    for (let i = 0; i < m.logLen; i++) {
      const a = m.log[i] & 63;
      const theirs = ((m.log[i] >> 6) & 1) !== us;
      if (!theirs) now[4] += A.isTruco(a) || A.isEnvido(a) ? 1 : 0;
      else if (A.isTruco(a)) now[0] = 1;
      else if (A.isEnvido(a)) {
        now[1] = 1;
        if (a !== A.ENVIDO) now[2] = 1;
      } else if (a === A.NO_QUIERO) now[3]++;
    }
    let sum = 0;
    let n = 0;
    for (let i = 0; i < m.nPlayed; i++) {
      if ((m.playedBy[i] & 1) === us) continue;
      sum += RANK[m.played[i]];
      n++;
    }
    now[5] = n ? (sum / n < 7 ? 1 : 0) : -1;
    now[6] = m.envidoDone && m.envidoAccepted ? 1 : 0;
    now[7] = m.envidoTeam === 1 - us ? 1 : 0;
  }

  private commit(): void {
    const [truco, envido, raised, folds, mine, weak, called, won] = this.now;
    const s = this.sum;
    this.hands++;
    s[0] += truco;
    s[1] += envido;
    s[2] += folds;
    s[3] += mine;
    if (truco && weak >= 0) {
      s[4]++;
      s[5] += weak;
    }
    if (envido && called) {
      s[6]++;
      s[7] += won;
      if (raised) {
        s[8]++;
        s[9] += won;
      }
    }
    const did = [truco, envido, raised, folds > 0 ? 1 : 0];
    for (let i = 0; i < 4; i++) this.recent[i] = KEEP * this.recent[i] + (1 - KEEP) * did[i];
  }

  /** Adds the counts to the inputs, smoothed toward a neutral prior. */
  write(x: Sparse): void {
    const s = this.sum;
    let k = SUMMARY;
    x.add(k++, Math.min(this.hands, 10) / 10);
    x.add(k++, (s[0] + 0.5) / (this.hands + 2));
    x.add(k++, (s[1] + 0.5) / (this.hands + 2));
    x.add(k++, (s[2] + 0.5) / (s[3] + 2));
    x.add(k++, (s[5] + 0.5) / (s[4] + 2));
    x.add(k++, s[4] / 10);
    x.add(k++, s[3] / 20);
    x.add(k++, (s[7] + 1) / (s[6] + 2));
    x.add(k++, (s[9] + 1) / (s[8] + 2));
    x.add(k++, Math.min(s[8], 5) / 5);
    for (let i = 0; i < 4; i++) x.add(k++, this.recent[i]);
  }
}

/** What a weaker bot leaves out of what it reads (`teambeginner.ts`): how the match stands, the
 * cards of the rounds already closed, or what was sung and said in this hand. The signals it noticed
 * stay: a person who is its partner would miss being understood. */
export const TEAM_FORGETS = ["score", "played", "said"] as const;
export type TeamForgets = (typeof TEAM_FORGETS)[number];

/** Whether input `i` tells what is forgotten. The first ones are in the order `readTeam` puts
 * them. */
const TELLS: Record<TeamForgets, (i: number, m: TeamTable) => boolean> = {
  score: (i) => (i >= 3 && i <= 6) || i === 36 || i === 37 || (i >= LACKS && i < TALLY),
  played: (i, m) => i >= PLAYED && i < PLAYED + m.rounds * SEATS * RANKS,
  said: (i) => (i >= 33 && i <= 35) || (i >= SAID && i < SHOWN),
};

/** Takes out of `x` what is forgotten. */
export function forgetTeam(x: Sparse, m: TeamTable, what: readonly TeamForgets[]): void {
  let n = 0;
  for (let k = 0; k < x.n; k++) {
    if (what.some((w) => TELLS[w](x.at[k], m))) continue;
    x.at[n] = x.at[k];
    x.value[n++] = x.value[k];
  }
  x.n = n;
}

/** Masks out a no quiero that alone hands the rivals the match (`clutch`, note 0069). What
 * they get for it is what the engine would give the chanter, one of them. */
function maskLosingFold(obs: TeamObservation, mask: Uint8Array): void {
  if (!mask[NO_QUIERO]) return;
  const m = obs.m;
  const them = 1 - (obs.seat & 1);
  const points = m.envidoPending !== NOBODY ? m.envidoValue(false, them) : m.trucoAccepted + 1;
  if (m.liveScore(them) + points >= m.target) mask[NO_QUIERO] = 0;
}

/** Makes its layer's signals, then plays the likeliest legal move. */
export class TeamDeepBot implements TeamBot {
  readonly name = "team-deep";
  readonly net: DeepNet;
  readonly habits = new Habits();
  readonly layer: SignalLayer;
  readonly x: Sparse;
  readonly mask = new Uint8Array(MOVES);
  readonly slots = new Int8Array(SLOTS);
  readonly p = new Float32Array(MOVES);
  readonly signal?: TeamBot["signal"];

  private readonly share: boolean;
  /** Draws each move from the policy, as in training, instead of playing the likeliest. */
  private readonly draws: boolean;

  constructor(net: DeepNet, layer: SignalLayer, draws = false) {
    this.net = net;
    this.draws = draws;
    this.share = net.shape.inputs === SHARED_INPUTS;
    this.x = new Sparse(this.share ? SHARED_INPUTS : TEAM_INPUTS);
    this.layer = layer;
    if (layer.offTurn) this.signal = (obs, rng) => layer.offTurn!(obs, rng);
  }

  reset(): void {
    this.habits.reset();
  }

  /** Reads the position and writes the policy to `p`; returns how many moves there are. */
  think(obs: TeamObservation): number {
    readTeam(obs, this.x, this.mask, this.slots);
    if (this.share) readMates(obs, this.x);
    maskLosingFold(obs, this.mask);
    // What its partners' cards make sure is sure too (`observeTeam` sees to its own).
    if (this.share && this.mask[NO_QUIERO]) {
      const envido = obs.m.envidoPending !== NOBODY;
      if (envido ? sureEnvido(obs, true) : surelyWon(obs, true)) this.mask[NO_QUIERO] = 0;
    }
    this.habits.see(obs);
    this.habits.write(this.x);
    let n = 0;
    for (let a = 0; a < DECK; a++) n += this.mask[a];
    // With one move there is nothing to choose.
    if (n > 1) this.net.forward(this.x, null, this.mask, this.p);
    else for (let a = 0; a < MOVES; a++) this.p[a] = this.mask[a];
    return n;
  }

  best(): number {
    let best = 0;
    for (let a = 1; a < MOVES; a++) if (this.p[a] > this.p[best]) best = a;
    return best;
  }

  act(obs: TeamObservation, rng: Rng): number {
    const signal = this.layer.send(obs, rng);
    if (signal >= 0) return signal;
    this.think(obs);
    return teamActionOf(obs, this.draws ? this.draw(rng) : this.best(), this.slots);
  }

  private draw(rng: Rng): number {
    let u = rng.next();
    for (let a = 0; a < MOVES; a++) if ((u -= this.p[a]) < 0) return a;
    return this.best();
  }
}

export function teamShape(params: Params): Shape {
  const inputs = Number(params.share ?? 0) === 1 ? SHARED_INPUTS : TEAM_INPUTS;
  return { hidden: Number(params.hidden ?? 32), history: "stats", inputs };
}

/** The net and the signal layer of a spec's params. */
export function teamParts(params: Params): [DeepNet, SignalLayer] {
  const shape = teamShape(params);
  const net = params.weights ? DeepNet.parse(shape, String(params.weights)) : new DeepNet(shape);
  const layer = String(params.layer ?? (Number(params.share ?? 0) === 1 ? "alone" : "live"));
  return [net, layerOf(layer, params)];
}

registerTeam(
  "team-deep",
  (params) => new TeamDeepBot(...teamParts(params), Number(params.sample ?? 0) === 1),
);
