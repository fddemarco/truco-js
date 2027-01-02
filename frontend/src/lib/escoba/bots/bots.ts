/**
 * Escoba's bots, for the lab and for the host's browser at the table. A bot sees what its
 * seat may know (`Obs`: its cards, the table, every card lifted so far, which is public, and
 * how many cards each seat holds) and picks one of the legal moves. Families:
 *
 * - `random`: any legal move (the server's easy).
 * - `greedy`: the server's normal and hard (`careful`: never leaves a table one card
 *   sweeps if it can help it), a port of `backend/app/escoba/bots.py` with its weights as
 *   params.
 * - `heur`: weighs a move by what it wins and what it gives away: the points still open (a
 *   card counts toward cards, coins, the seventy race only while they are undecided), and the
 *   chance the next player holds a card that sweeps the table it leaves, from the cards not
 *   seen yet. Tunable.
 * - `pimc`: deals the unseen cards at random (others' hands and the stock) `samples` times,
 *   plays every legal move out to the end of the hand with `heur` for everyone, and keeps
 *   the move whose hand ends best for its team.
 *
 * Plain Node TypeScript (the lab's workers import it): relative imports only.
 */

import { Rng } from "@games/lab/rng";
import { DECK_SIZE, NUMBER, SUIT } from "../../bots/sim/cards.ts";
import {
  FIFTEEN,
  Hand,
  COIN,
  SEVENTY,
  SEVEN_OF_COINS,
  VALUE,
  tableSum,
  teamOf,
  type Move,
  type Seating,
} from "../sim/game.ts";

export type Params = Record<string, number | string | null>;
export type Spec = { family: string; name?: string; params?: Params };

/** What one seat knows. */
export type Obs = {
  seating: Seating;
  seat: number;
  dealer: number;
  hand: number[];
  table: number[];
  legal: Move[];
  /** Every card lifted this hand, by team (lifting is done face up). */
  lifted: number[][];
  escobas: number[];
  /** Cards left to deal. */
  stock: number;
  /** Cards in each seat's hand. */
  holding: number[];
  lastTaker: number;
  score: number[];
  target: number;
};

/** All the chance that the server's levels take. */
type Dice = Pick<Rng, "int">;
interface LevelBot {
  readonly name: string;
  decide(obs: Obs, rng: Dice): number;
}

export interface Bot {
  readonly name: string;
  /** The index of the chosen move in `obs.legal`. */
  decide(obs: Obs, rng: Rng): number;
}

/** A seat's view of a hand in the sim. */
export function observe(hand: Hand, seat: number, score: number[], target: number): Obs {
  return {
    seating: hand.seating,
    seat,
    dealer: hand.dealer,
    hand: [...hand.hands[seat]],
    table: [...hand.table],
    legal: hand.legal(seat),
    lifted: hand.lifted.map((p) => [...p]),
    escobas: [...hand.escobas],
    stock: hand.stock.length,
    holding: hand.hands.map((h) => h.length),
    lastTaker: hand.lastTaker,
    score: [...score],
    target,
  };
}

const num = (p: Params | undefined, k: string, d: number) => {
  const v = p?.[k];
  return typeof v === "number" ? v : v == null ? d : Number(v);
};

/** The cards this seat hasn't seen: not in its hand, on the table or lifted. */
export function unseen(o: Obs): number[] {
  const seen = new Uint8Array(DECK_SIZE);
  for (const c of o.hand) seen[c] = 1;
  for (const c of o.table) seen[c] = 1;
  for (const p of o.lifted) for (const c of p) seen[c] = 1;
  const out: number[] = [];
  for (let c = 0; c < DECK_SIZE; c++) if (!seen[c]) out.push(c);
  return out;
}

/** One card (1 to 10) lifts a whole table summing 5 to 14 (E6.1). */
export const sweepable = (sum: number) => sum >= FIFTEEN - 10 && sum <= FIFTEEN - 1;

// --- random --------------------------------------------------------------------------------

const random = (name: string): LevelBot => ({ name, decide: (o, rng) => rng.int(o.legal.length) });

// --- greedy: the server's bots ---------------------------------------------------------------

function greedy(name: string, p?: Params): LevelBot {
  const w = {
    sevenOfCoins: num(p, "sevenOfCoins", 6),
    seven: num(p, "seven", 3),
    coin: num(p, "coin", 1.5),
    sixAce: num(p, "sixAce", 1),
    escoba: num(p, "escoba", 20),
    sweep: num(p, "sweep", 15),
    careful: num(p, "careful", 1),
  };
  const worth = (c: number) =>
    1 +
    (c === SEVEN_OF_COINS ? w.sevenOfCoins : 0) +
    (NUMBER[c] === 7 ? w.seven : 0) +
    (SUIT[c] === COIN ? w.coin : 0) +
    (NUMBER[c] === 6 || NUMBER[c] === 1 ? w.sixAce : 0);
  const score = (o: Obs, m: Move) => {
    let s: number;
    let left: number;
    if (m.take.length) {
      const escoba = m.take.length === o.table.length;
      s = 100 + worth(m.card) + m.take.reduce((a, c) => a + worth(c), 0) + (escoba ? w.escoba : 0);
      left = tableSum(o.table) - tableSum(m.take);
    } else {
      s = -worth(m.card) - VALUE[m.card] / 20;
      left = tableSum(o.table) + VALUE[m.card];
    }
    const remains = o.table.length > 0 && (m.take.length < o.table.length || !m.take.length);
    if (w.careful && remains && sweepable(left)) s -= w.sweep;
    return s;
  };
  return {
    name,
    decide(o, rng) {
      const scores = o.legal.map((m) => score(o, m));
      const best = Math.max(...scores);
      const ties = scores.flatMap((s, i) => (s === best ? [i] : []));
      return ties[rng.int(ties.length)];
    },
  };
}

/** The bots that play at the table itself, by level. */
export const LEVELS: Record<"easy" | "normal" | "hard", LevelBot> = {
  easy: random("easy"),
  normal: greedy("normal", { careful: 0 }),
  hard: greedy("hard"),
};

// --- heur: what a move wins and what it gives away -----------------------------------------------

/** The chance that someone holding `hold` of `pool` unseen cards has one of `good` of them. */
function holdsOne(pool: number, good: number, hold: number): number {
  if (good <= 0 || hold <= 0) return 0;
  let none = 1;
  for (let i = 0; i < hold; i++) none *= Math.max(0, pool - good - i) / (pool - i);
  return 1 - none;
}

export type HeurWeights = {
  escoba: number;
  card: number;
  coin: number;
  sevenOfCoins: number;
  seventy: number;
  risk: number;
  keep: number;
  last: number;
};

export const HEUR_DEFAULTS: HeurWeights = {
  escoba: 1.0,
  card: 0.06,
  coin: 0.12,
  sevenOfCoins: 1.0,
  seventy: 0.08,
  risk: 1.0,
  keep: 0.05,
  last: 0.3,
};

/** A move's worth in points of the hand, roughly: what it lifts, the escoba, and what the
 * table it leaves gives the next player. */
export function heurScore(o: Obs, m: Move, w: HeurWeights, pool: number[]): number {
  const { seating, seat } = o;
  const team = teamOf(seating, seat);
  const others = o.lifted.filter((_, t) => t !== team);
  const mine = o.lifted[team];
  const half = DECK_SIZE / 2;
  const cardsOpen = mine.length <= half && others.every((p) => p.length <= half);
  const coinsMine = mine.filter((c) => SUIT[c] === COIN).length;
  const coinsOpen =
    coinsMine <= 5 && others.every((p) => p.filter((c) => SUIT[c] === COIN).length <= 5);
  // The seventy race: a card is worth what it adds over the best of its suit so far.
  const bestOf = [0, 0, 0, 0];
  for (const c of mine) bestOf[SUIT[c]] = Math.max(bestOf[SUIT[c]], SEVENTY[c]);
  let v = 0;
  if (m.take.length) {
    const lifted = [m.card, ...m.take];
    for (const c of lifted) {
      if (cardsOpen) v += w.card;
      if (SUIT[c] === COIN && coinsOpen) v += w.coin;
      if (c === SEVEN_OF_COINS) v += w.sevenOfCoins;
      const gain = SEVENTY[c] - bestOf[SUIT[c]];
      if (gain > 0) {
        v += (w.seventy * gain) / 10;
        bestOf[SUIT[c]] = SEVENTY[c];
      }
    }
    if (m.take.length === o.table.length) v += w.escoba;
  } else {
    // A card dropped is a card the others may lift: its own worth, as a cost.
    const c = m.card;
    v -= w.keep * (1 + (SUIT[c] === COIN ? 1 : 0) + (NUMBER[c] === 7 ? 2 : 0));
    if (c === SEVEN_OF_COINS) v -= w.sevenOfCoins * 0.5;
  }
  // The table it leaves: can the next player sweep it?
  const left = m.take.length ? o.table.filter((c) => !m.take.includes(c)) : [...o.table, m.card];
  const sum = tableSum(left);
  const next = (seat + 1) % seating.players;
  if (left.length && sweepable(sum) && teamOf(seating, next) !== team) {
    const need = FIFTEEN - sum;
    const good = pool.filter((c) => VALUE[c] === need).length;
    const p = holdsOne(pool.length, good, o.holding[next]);
    v -= w.risk * p * (1 + left.length * w.card * 2);
  }
  // Late in the hand, the last taker gets the rest (E7.2).
  if (m.take.length && o.stock === 0) v += (w.last * left.length) / 4;
  return v;
}

function heur(name: string, p?: Params): Bot {
  const w = { ...HEUR_DEFAULTS };
  for (const k of Object.keys(w) as (keyof HeurWeights)[]) w[k] = num(p, k, w[k]);
  return {
    name,
    decide(o, rng) {
      const pool = unseen(o);
      let best = -Infinity;
      let ties: number[] = [];
      o.legal.forEach((m, i) => {
        const s = heurScore(o, m, w, pool);
        if (s > best + 1e-9) [best, ties] = [s, [i]];
        else if (Math.abs(s - best) <= 1e-9) ties.push(i);
      });
      return ties[rng.int(ties.length)];
    },
  };
}

// --- pimc: sampling the unseen cards ----------------------------------------------------------

/** A hand rebuilt from what `o`'s seat knows, the unseen cards dealt from `rng`. */
export function determinize(o: Obs, rng: Rng): Hand {
  const pool = unseen(o);
  rng.shuffle(pool);
  const hand = Object.create(Hand.prototype) as Hand;
  const h = hand as unknown as {
    seating: Seating;
    dealer: number;
    stock: number[];
    hands: number[][];
    table: number[];
    piles: number[][];
    lifted: number[][];
    escobas: number[];
    lastTaker: number;
    toAct: number;
    result: null;
  };
  let at = 0;
  h.seating = o.seating;
  h.dealer = o.dealer;
  h.hands = o.holding.map((n, s) => (s === o.seat ? [...o.hand] : pool.slice(at, (at += n))));
  h.stock = pool.slice(at, at + o.stock);
  h.table = [...o.table];
  h.piles = o.lifted.map((p) => [...p]);
  h.lifted = h.piles;
  h.escobas = [...o.escobas];
  h.lastTaker = o.lastTaker;
  h.toAct = o.seat;
  h.result = null;
  return hand;
}

function pimc(name: string, p?: Params): Bot {
  const samples = Math.max(1, Math.round(num(p, "samples", 24)));
  const policy = heur("rollout", p);
  return {
    name,
    decide(o, rng) {
      if (o.legal.length === 1) return 0;
      const team = teamOf(o.seating, o.seat);
      const totals = new Float64Array(o.legal.length);
      for (let s = 0; s < samples; s++) {
        const seed = rng.u32();
        for (let i = 0; i < o.legal.length; i++) {
          // The same deal for every move: their difference is the move's, not the deal's.
          const r = new Rng(seed);
          const hand = determinize(o, r);
          hand.play(o.seat, o.legal[i]);
          while (!hand.finished) {
            const seat = hand.toAct;
            const obs = observe(hand, seat, o.score, o.target);
            hand.play(seat, obs.legal[policy.decide(obs, r)]);
          }
          const res = hand.result!;
          let others = 0;
          res.forEach((c, t) => {
            if (t !== team) others = Math.max(others, c.total);
          });
          totals[i] += res[team].total - others;
        }
      }
      let best = 0;
      for (let i = 1; i < totals.length; i++) if (totals[i] > totals[best]) best = i;
      return best;
    },
  };
}

// --- the registry ---------------------------------------------------------------------------

export const FAMILIES: Record<string, (name: string, p?: Params) => Bot> = {
  random,
  greedy,
  heur,
  pimc,
};

/** The baselines by name: the server's three levels and the defaults of each family. */
export const BASELINES: Record<string, Spec> = {
  random: { family: "random", name: "random" },
  easy: { family: "random", name: "easy" },
  normal: { family: "greedy", name: "normal", params: { careful: 0 } },
  hard: { family: "greedy", name: "hard", params: { careful: 1 } },
  heur: { family: "heur", name: "heur" },
  pimc: { family: "pimc", name: "pimc" },
};

export function build(spec: Spec): Bot {
  const make = FAMILIES[spec.family];
  if (!make) throw new Error(`unknown escoba bot family: ${spec.family}`);
  return make(spec.name ?? spec.family, spec.params);
}
