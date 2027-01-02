/**
 * Exact card-play endgames. Once the rival has played a card, the hands it can still hold are
 * few (at most C(34, 2) = 561), and the rest of the hand's card play is at most six plies, so a
 * seat can solve it: for every rival hand that fits what it has seen (the cards out, and the
 * tally the rival said aloud in an accepted envido, 11.5), play the cards out by minimax and see
 * whether the truco part is mine.
 *
 * - `solve` gives the share of those hands I win with best play by both seats (the rival is
 *   assumed to play as if it saw my cards, so this is a lower bound against a real rival).
 * - `lock` wraps any bot (`base`, a BotSpec as JSON) and overrides it only where the solver is
 *   certain: with a sure win it raises the truco as far as it can, and plays a card that keeps
 *   the win; with a sure loss it no longer pays to see a truco (raises, the base's bluffs, are
 *   left alone). Everywhere else the base plays. With `cards: 1`, whenever the base plays a
 *   card the solver picks which one (the most rival hands won).
 */

import * as A from "../sim/actions.ts";
import { DECK_SIZE, RANK, tally } from "../sim/cards.ts";
import { ANSWERING, Duel, FINISHED, NOBODY } from "../sim/duel.ts";
import type { Rng } from "../sim/rng.ts";
import { build, register, type Bot, type BotSpec, type Params } from "./bot.ts";
import type { Observation } from "./obs.ts";

export type Solution = {
  /** Rival hands that fit what was seen (0: not solved, the rival still hides three). */
  hands: number;
  /** Of those, the hands I win with best card play. */
  wins: number;
  /**
   * With a sure win, a card that keeps it in every hand; with `cards`, otherwise the card that
   * wins in the most hands (ties to the cheapest); else -1.
   */
  card: number;
};

const scratch = new Duel();
const unseen = new Int8Array(DECK_SIZE);
const rivalPlayed = new Int8Array(3);
const cardsOut = new Int8Array(3);
/** One snapshot per ply, so the search allocates nothing. */
const stack = Array.from({ length: 8 }, () => new Duel());

/** Card play only, from `d` (no pending call): 1 if `me` wins the truco part, else 0. */
function minimax(d: Duel, me: number, depth = 0): number {
  if (d.phase === FINISHED || d.winner !== NOBODY) return d.winner === me ? 1 : 0;
  const seat = d.toAct;
  const saved = stack[depth].copyFrom(d);
  let best = seat === me ? 0 : 1;
  for (let i = seat * 3; i < seat * 3 + 3; i++) {
    const c = saved.hand[i];
    if (c < 0) continue;
    d.copyFrom(saved);
    d.apply(c);
    const v = minimax(d, me, depth + 1);
    if (seat === me ? v > best : v < best) best = v;
    if (seat === me ? best === 1 : best === 0) break;
  }
  d.copyFrom(saved);
  return best;
}

/** Outcomes by the rival's hidden ranks: the card play turns only on ranks (equal ranks tie),
 * so hands with the same ones are played out once. -1: not yet. Cleared per root position. */
const byRanks = new Int8Array(16 * 16);
const ranksKey = (a: number, b: number): number => {
  const x = a >= 0 ? RANK[a] : 0;
  const y = b >= 0 ? RANK[b] : 0;
  return x > y ? x * 16 + y : y * 16 + x;
};

/**
 * Solves the card play from `obs` for its seat. With a truco waiting for my answer it is
 * solved as if accepted; with an envido waiting, or with three rival cards hidden, it isn't.
 */
export function solve(obs: Observation, cards = false): Solution {
  const d = obs.d;
  const me = obs.seat;
  const r = obs.rival;
  const out: Solution = { hands: 0, wins: 0, card: -1 };
  if (d.envidoPending !== NOBODY) return out;
  let nPlayed = 0;
  for (let i = 0; i < d.rounds * 2 + d.inRound; i++) {
    if (d.playedBy[i] === r) rivalPlayed[nPlayed++] = d.played[i];
  }
  const hidden = 3 - nPlayed;
  if (hidden === 3) return out;
  // The deck minus my three cards and the rival's played ones.
  let nUnseen = 0;
  for (let c = 0; c < DECK_SIZE; c++) {
    let seen = false;
    for (let i = me * 3; i < me * 3 + 3; i++) if (d.dealt[i] === c) seen = true;
    for (let i = 0; i < nPlayed; i++) if (rivalPlayed[i] === c) seen = true;
    if (!seen) unseen[nUnseen++] = c;
  }
  const said = d.said[r];
  byRanks.fill(-1);
  const tryHand = (a: number, b: number) => {
    // The rival's whole hand: what it played plus `a`, `b` (-1 when not hidden).
    let k = 0;
    for (let i = 0; i < nPlayed; i++) cardsOut[k++] = rivalPlayed[i];
    if (a >= 0) cardsOut[k++] = a;
    if (b >= 0) cardsOut[k++] = b;
    if (said >= 0 && tally(cardsOut[0], cardsOut[1], cardsOut[2]) !== said) return;
    out.hands++;
    const key = ranksKey(a, b);
    if (byRanks[key] >= 0) {
      out.wins += byRanks[key];
      return;
    }
    scratch.copyFrom(d);
    for (let i = r * 3; i < r * 3 + 3; i++) scratch.hand[i] = -1;
    if (a >= 0) scratch.hand[r * 3] = a;
    if (b >= 0) scratch.hand[r * 3 + 1] = b;
    if (scratch.phase === ANSWERING) scratch.apply(A.QUIERO);
    out.wins += byRanks[key] = minimax(scratch, me);
  };
  if (hidden === 0) tryHand(-1, -1);
  else if (hidden === 1) for (let i = 0; i < nUnseen; i++) tryHand(unseen[i], -1);
  else
    for (let i = 0; i < nUnseen; i++)
      for (let j = i + 1; j < nUnseen; j++) tryHand(unseen[i], unseen[j]);
  if (out.hands > 0 && (cards || out.wins === out.hands)) {
    out.card = bestCard(obs, unseen, nUnseen, hidden, nPlayed, said, out.wins === out.hands);
  }
  return out;
}

/**
 * The card of mine that wins against the most rival hands that fit, cheapest first on ties
 * (with `all`, only a card that wins against every one of them, else -1).
 */
function bestCard(
  obs: Observation,
  pool: Int8Array,
  nPool: number,
  hidden: number,
  nPlayed: number,
  said: number,
  all: boolean,
): number {
  const d = obs.d;
  const me = obs.seat;
  const r = obs.rival;
  if (d.toAct !== me || d.phase === ANSWERING) return -1;
  // Cheapest first, so a lock spends as little as it can.
  const mine: number[] = [];
  for (let i = me * 3; i < me * 3 + 3; i++) if (d.hand[i] >= 0) mine.push(d.hand[i]);
  mine.sort((x, y) => RANK[x] - RANK[y]);
  let pick = -1;
  let pickWins = -1;
  for (const card of mine) {
    let wins = 0;
    let fits = 0;
    byRanks.fill(-1);
    const check = (a: number, b: number): boolean => {
      let k = 0;
      for (let i = 0; i < nPlayed; i++) cardsOut[k++] = rivalPlayed[i];
      if (a >= 0) cardsOut[k++] = a;
      if (b >= 0) cardsOut[k++] = b;
      if (said >= 0 && tally(cardsOut[0], cardsOut[1], cardsOut[2]) !== said) return true;
      fits++;
      const key = ranksKey(a, b);
      if (byRanks[key] < 0) {
        scratch.copyFrom(d);
        for (let i = r * 3; i < r * 3 + 3; i++) scratch.hand[i] = -1;
        if (a >= 0) scratch.hand[r * 3] = a;
        if (b >= 0) scratch.hand[r * 3 + 1] = b;
        scratch.apply(card);
        byRanks[key] = minimax(scratch, me);
      }
      const won = byRanks[key] === 1;
      if (won) wins++;
      return won || !all;
    };
    let going = true;
    if (hidden === 0) going = check(-1, -1);
    else if (hidden === 1) {
      for (let i = 0; i < nPool && going; i++) going = check(pool[i], -1);
    } else {
      for (let i = 0; i < nPool && going; i++)
        for (let j = i + 1; j < nPool && going; j++) going = check(pool[i], pool[j]);
    }
    if (all) {
      if (going && fits > 0) return card;
    } else if (wins > pickWins) {
      pick = card;
      pickWins = wins;
    }
  }
  return pick;
}

function firstLegal(obs: Observation, ...actions: number[]): number {
  for (const a of actions) if (obs.isLegal(a)) return a;
  return -1;
}

export class LockBot implements Bot {
  readonly name: string;
  private readonly base: Bot;
  /** Also play every solvable card by the solver (the most rival hands won), not the base's. */
  private readonly cards: boolean;
  constructor(params: Params) {
    const spec = JSON.parse(String(params.base ?? '{"family":"smart"}')) as BotSpec;
    this.base = build(spec);
    this.cards = Number(params.cards ?? 0) === 1;
    this.name = `lock(${spec.name ?? spec.family})`;
  }
  reset(): void {
    this.base.reset?.();
  }
  act(obs: Observation, rng: Rng): number {
    // The base always sees the move, so a stateful base keeps its memory.
    const a = this.base.act(obs, rng);
    const d = obs.d;
    if (d.envidoPending !== NOBODY) return a;
    // Only the truco part: keep the envido's word when it is still open.
    const s = solve(obs, this.cards && A.isPlay(a));
    if (s.hands === 0) return a;
    const answering = d.phase === ANSWERING;
    if (s.wins === s.hands) {
      if (A.isEnvido(a)) return a;
      const raise = firstLegal(obs, A.VALE_CUATRO, A.RETRUCO, A.TRUCO);
      if (raise >= 0) return raise;
      if (answering) return A.QUIERO;
      return s.card >= 0 ? s.card : a;
    }
    if (s.wins === 0) {
      if (answering && a === A.QUIERO) return A.NO_QUIERO;
    }
    // The base chose to play a card: the solver picks which.
    if (this.cards && A.isPlay(a) && s.card >= 0) return s.card;
    return a;
  }
}

register("lock", (params) => new LockBot(params));
