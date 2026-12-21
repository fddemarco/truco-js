/**
 * Chinchón's bots, for the lab and for the host's browser at the table. A bot sees what its
 * seat may know (`Obs`: its cards, the pozo as it was thrown, the cards others took from the
 * pozo and still hold, how many cards are left in the mazo) and picks one of the legal moves.
 * Families:
 *
 * - `random`: any legal move.
 * - `server`: the server's facil, normal and dificil (`level`), a port of
 *   `backend/app/chinchon/bots.py`.
 * - `heur`: values a hand by its loose points (weighed more as the mazo runs down, when a
 *   cut is nearer) against its outs (the unseen cards that would make or grow a juego), takes
 *   the pozo when that beats the hand it has, keeps from the next player the cards they
 *   collect, and cuts or holds for a menos diez by its params. Tunable.
 *
 * Plain Node TypeScript (the lab's workers import it): relative imports only.
 */

import type { Rng } from "@juegos/lab/rng";
import { DISCARD, DRAW, MAX_CUT, type Config, type Hand, type Move } from "../sim/game.ts";
import {
  arrange,
  deck,
  isComodin,
  isEscalera,
  isMeld,
  isPierna,
  numberOf,
  order,
  points,
  suitOf,
  type Order,
} from "../sim/melds.ts";

export type Params = Record<string, number | string | null>;
export type Spec = { family: string; name?: string; params?: Params };

/** What one seat knows. */
export type Obs = {
  config: Config;
  seat: number;
  /** The seats still in this hand, in order. */
  seats: number[];
  phase: typeof DRAW | typeof DISCARD;
  hand: number[];
  /** The pozo, its top last: every card in it was thrown face up. */
  pozo: number[];
  /** The cards each seat took from the pozo and still holds. */
  known: number[][];
  /** Cards in each seat's hand. */
  holding: number[];
  /** Cards left in the mazo. */
  stock: number;
  rebuilt: boolean;
  scores: number[];
  legal: Move[];
};

export interface Bot {
  readonly name: string;
  /** The index of the chosen move in `obs.legal`. */
  decide(obs: Obs, rng: Rng): number;
}

/** A seat's view of a hand in the sim. */
export function observe(hand: Hand, seat: number, scores: readonly number[]): Obs {
  return {
    config: hand.config,
    seat,
    seats: hand.seats,
    phase: hand.phase === DRAW ? DRAW : DISCARD,
    hand: [...hand.hands[seat]],
    pozo: [...hand.pozo],
    known: hand.known.map((k) => [...k]),
    holding: hand.hands.map((h) => h.length),
    stock: hand.stock.length,
    rebuilt: hand.rebuilt,
    scores: [...scores],
    legal: hand.legal(seat),
  };
}

const num = (p: Params | undefined, k: string, d: number) => {
  const v = p?.[k];
  return typeof v === "number" ? v : v == null ? d : Number(v);
};

const without = (cards: readonly number[], card: number) => {
  const rest = [...cards];
  rest.splice(rest.indexOf(card), 1);
  return rest;
};

const loose = (cards: readonly number[], numbers: Order) => arrange(cards, numbers).points;

/** The cards this seat hasn't seen: not in its hand, the pozo or known to be in another's. */
export function unseen(o: Obs): number[] {
  const seen = new Set<number>([...o.hand, ...o.pozo, ...o.known.flat()]);
  return deck(o.config.deck).filter((c) => !seen.has(c));
}

const indexOf = (o: Obs, test: (m: Move) => boolean) => {
  const i = o.legal.findIndex(test);
  if (i < 0) throw new Error("no such legal move");
  return i;
};

// --- random --------------------------------------------------------------------------------

const random = (name: string): Bot => ({ name, decide: (o, rng) => rng.int(o.legal.length) });

// --- server: the server's three levels ------------------------------------------------------

/** How close the loose cards are to juegos: a pair, or two of a suit within two steps. */
function potential(cards: readonly number[], numbers: Order): number {
  const left = arrange(cards, numbers).loose.filter((c) => !isComodin(c));
  let found = 0;
  for (let i = 0; i < left.length; i++) {
    for (let j = i + 1; j < left.length; j++) {
      const [a, b] = [left[i], left[j]];
      if (
        numberOf(a) === numberOf(b) ||
        (suitOf(a) === suitOf(b) &&
          Math.abs(numbers.indexOf(numberOf(a)) - numbers.indexOf(numberOf(b))) <= 2)
      )
        found++;
    }
  }
  return found;
}

function server(name: string, p?: Params): Bot {
  const level = String(p?.level ?? "dificil");
  if (!["facil", "normal", "dificil"].includes(level)) throw new Error(`unknown level ${level}`);
  return {
    name,
    decide(o, rng) {
      const numbers = order(o.config.deck);
      const cards = o.hand;
      if (o.phase === DRAW) {
        const top = o.pozo[o.pozo.length - 1];
        const withTop = [...cards, top];
        let after = Infinity;
        for (const c of cards) {
          if (!isComodin(c)) after = Math.min(after, loose(without(withTop, c), numbers));
        }
        const now = loose(cards, numbers);
        let take: boolean;
        if (level === "facil") take = !arrange(withTop, numbers).loose.includes(top);
        else if (level === "normal") take = after < now - Math.floor(points(top) / 2);
        else take = after < now - 1;
        const source = take ? "pozo" : "mazo";
        return indexOf(o, (m) => m.kind === "robar" && m.source === source);
      }
      const cuts = o.legal.filter((m) => m.kind === "cortar");
      if (cuts.length) {
        let best = cuts[0];
        let left = loose(without(cards, best.card), numbers);
        for (const m of cuts.slice(1)) {
          const l = loose(without(cards, m.card), numbers);
          if (l < left) [best, left] = [m, l];
        }
        let hold = level === "dificil" && left > 0 && o.stock > 20 && left <= 2;
        if (level === "facil" && rng.next() < 0.2) hold = true;
        if (!hold) return o.legal.indexOf(best);
      }
      const throws = o.legal.flatMap((m) => (m.kind === "tirar" ? [m.card] : []));
      let card: number;
      if (level === "facil") {
        const looseCards = arrange(cards, numbers).loose.filter((c) => throws.includes(c));
        const from = looseCards.length ? looseCards : throws;
        card = from.reduce((a, c) => (points(c) > points(a) ? c : a));
      } else {
        const cost = (c: number): [number, number] => {
          const rest = without(cards, c);
          let score = loose(rest, numbers);
          if (level === "dificil") score -= 2.5 * potential(rest, numbers);
          return [score, -points(c)];
        };
        card = throws[0];
        let best = cost(card);
        for (const c of throws.slice(1)) {
          const k = cost(c);
          if (k[0] < best[0] || (k[0] === best[0] && k[1] < best[1])) [card, best] = [c, k];
        }
      }
      return indexOf(o, (m) => m.kind === "tirar" && m.card === card);
    },
  };
}

// --- heur: loose points against outs ---------------------------------------------------------

export type HeurWeights = {
  /** Value of one out (an unseen card that makes or grows a juego), per card of mazo left. */
  outs: number;
  /** How much more loose points weigh as the mazo runs down (0: always the same). */
  late: number;
  /** Extra gain a pozo card must bring over the hand as it is. */
  take: number;
  /** Penalty for throwing a card the next player can use with what they took. */
  feed: number;
  /** Hold a cut leaving at most this many points, hoping for a menos diez... */
  hold: number;
  /** ...while the mazo has more than this many cards. */
  young: number;
  /** Value of each pair of loose cards close to a juego (the server's dificil counts 2.5). */
  pair: number;
};

export const HEUR_DEFAULTS: HeurWeights = {
  outs: 0.6,
  late: 1,
  take: 0,
  feed: 3,
  hold: 2,
  young: 20,
  pair: 0,
};

/** The unseen cards that would join `hand`'s loose cards into a juego or grow one of its juegos. */
export function outs(hand: readonly number[], pool: readonly number[], numbers: Order): number {
  const a = arrange(hand, numbers);
  const free = a.loose.filter((c) => !isComodin(c));
  let found = 0;
  for (const u of pool) {
    let hit = false;
    if (isComodin(u)) hit = free.length >= 2 || a.melds.length > 0;
    for (let i = 0; !hit && i < free.length; i++) {
      for (let j = i + 1; !hit && j < free.length; j++)
        hit = isMeld([free[i], free[j], u], numbers);
    }
    for (let k = 0; !hit && k < a.melds.length; k++) {
      const m = a.melds[k];
      hit = isEscalera([...m, u], numbers) || isPierna([...m, u]);
    }
    if (hit) found++;
  }
  return found;
}

/** A 7-card hand's worth: minus its loose points, plus its outs while the mazo lasts. */
export function value(
  hand: readonly number[],
  pool: readonly number[],
  o: Obs,
  w: HeurWeights,
): number {
  const numbers = order(o.config.deck);
  const total = o.config.deck - 7 * o.seats.length - 1;
  const left = Math.max(0, Math.min(1, o.stock / Math.max(1, total)));
  const pts = loose(hand, numbers);
  const chance = pool.length ? outs(hand, pool, numbers) / pool.length : 0;
  // The turns left before someone cuts are few: a card drawn per turn, about 1 in 6 cuts.
  const pairs = w.pair ? w.pair * potential(hand, numbers) : 0;
  return -pts * (1 + w.late * (1 - left)) + w.outs * chance * pts * left * 6 + pairs;
}

/** Whether `card` is close to what the next player is known to hold: the same number, or
 * the same suit a step or two away (they took it from the pozo to build on it). */
function feeds(card: number, theirs: readonly number[], numbers: Order): boolean {
  const at = numbers.indexOf(numberOf(card));
  return theirs.some(
    (t) =>
      numberOf(t) === numberOf(card) ||
      (suitOf(t) === suitOf(card) && Math.abs(numbers.indexOf(numberOf(t)) - at) <= 2),
  );
}

function heur(name: string, p?: Params): Bot {
  const w: HeurWeights = { ...HEUR_DEFAULTS };
  for (const k of Object.keys(w) as (keyof HeurWeights)[]) w[k] = num(p, k, w[k]);
  return {
    name,
    decide(o) {
      const numbers = order(o.config.deck);
      const pool = unseen(o);
      const next = o.seats[(o.seats.indexOf(o.seat) + 1) % o.seats.length];
      /** The best throw from 8 cards: its card and the value it leaves. */
      const bestThrow = (cards: readonly number[], banned: number): [number, number] => {
        let card = -1;
        let best = -Infinity;
        for (const c of cards) {
          if (isComodin(c) || c === banned) continue;
          let v = value(without(cards, c), pool, o, w);
          if (next !== o.seat && feeds(c, o.known[next], numbers)) v -= w.feed;
          v += points(c) * 1e-3; // on a tie, the higher card goes
          if (v > best) [card, best] = [c, v];
        }
        return [card, best];
      };
      if (o.phase === DRAW) {
        const top = o.pozo[o.pozo.length - 1];
        const [, after] = bestThrow([...o.hand, top], top);
        const now = value(o.hand, pool, o, w);
        const source = after > now + w.take ? "pozo" : "mazo";
        return indexOf(o, (m) => m.kind === "robar" && m.source === source);
      }
      let cut = -1;
      let cutLeft = Infinity;
      o.legal.forEach((m, i) => {
        if (m.kind !== "cortar") return;
        const l = loose(without(o.hand, m.card), numbers);
        if (l < cutLeft) [cut, cutLeft] = [i, l];
      });
      if (cut >= 0 && cutLeft <= MAX_CUT) {
        const hold = cutLeft > 0 && cutLeft <= w.hold && o.stock > w.young;
        if (!hold) return cut;
      }
      const throws = o.legal.flatMap((m) => (m.kind === "tirar" ? [m.card] : []));
      const [card] = bestThrow(
        o.hand,
        o.hand.find((c) => !isComodin(c) && !throws.includes(c)) ?? -1,
      );
      return indexOf(o, (m) => m.kind === "tirar" && m.card === card);
    },
  };
}

// --- the registry ---------------------------------------------------------------------------

export const FAMILIES: Record<string, (name: string, p?: Params) => Bot> = { random, server, heur };

/** The baselines by name: the server's three levels and the defaults of each family. */
export const BASELINES: Record<string, Spec> = {
  random: { family: "random", name: "random" },
  facil: { family: "server", name: "facil", params: { level: "facil" } },
  normal: { family: "server", name: "normal", params: { level: "normal" } },
  dificil: { family: "server", name: "dificil", params: { level: "dificil" } },
  heur: { family: "heur", name: "heur" },
};

export function build(spec: Spec): Bot {
  const make = FAMILIES[spec.family];
  if (!make) throw new Error(`unknown chinchón bot family: ${spec.family}`);
  return make(spec.name ?? spec.family, spec.params);
}
