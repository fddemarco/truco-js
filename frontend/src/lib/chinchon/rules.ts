/**
 * Chinchón's juegos and cuts in a few lines, for the lessons to work their answers out
 * (docs/reglamento-chinchon.md, the 50-card deck; the engine, `backend/app/chinchon/`, is
 * the referee and lays hands down at the table).
 */
import type { Card } from "$lib/learn/course";

export interface Arrangement {
  melds: Card[][];
  loose: Card[];
  points: number;
}

/** The most loose points a cut allows (C6.1). */
export const MAX_CUT = 5;

/** What a cut scores: the loose points, or menos diez with none (C7.1, C7.2). */
export const cutScore = (laid: Arrangement) => (laid.points === 0 ? -10 : laid.points);

/** A deck's juegos: which card is its comodín, what one counts loose, and the numbers in
 * escalera order. Conga's (`$lib/conga/rules`) is another deck of the same rules. */
export function juegos(deck: {
  joker: (c: Card) => boolean;
  jokerPoints: number;
  numbers: readonly number[];
}) {
  const { joker, jokerPoints, numbers } = deck;

  /** A loose card's points: its number, or the comodín's (C1.3). */
  const points = (c: Card) => (joker(c) ? jokerPoints : c.number);

  const total = (cards: Card[]) => cards.reduce((n, c) => n + points(c), 0);

  /** Three or four of one number, a comodín at most (C5.3, C5.4). */
  function isPierna(cards: Card[]): boolean {
    const naturals = cards.filter((c) => !joker(c));
    if (cards.length - naturals.length > 1 || cards.length < 3 || cards.length > 4) return false;
    return naturals.length > 0 && new Set(naturals.map((c) => c.number)).size === 1;
  }

  /** Three or more in a row of one suit, ace only at the bottom; a comodín fills a gap or an
   * end (C5.2, C1.2, C5.4). */
  function isEscalera(cards: Card[]): boolean {
    const naturals = cards.filter((c) => !joker(c));
    const jokers = cards.length - naturals.length;
    if (jokers > 1 || cards.length < 3 || !naturals.length) return false;
    if (new Set(naturals.map((c) => c.suit)).size !== 1) return false;
    const places = naturals.map((c) => numbers.indexOf(c.number)).sort((a, b) => a - b);
    if (new Set(places).size !== places.length) return false;
    const span = places[places.length - 1] - places[0] + 1;
    const gaps = span - places.length;
    return gaps <= jokers && span + (jokers - gaps) <= numbers.length;
  }

  const isMeld = (cards: Card[]) => isPierna(cards) || isEscalera(cards);

  /** Seven cards in one escalera with no comodín (C7.3). */
  const isChinchon = (cards: Card[]) =>
    cards.length === 7 && !cards.some(joker) && isEscalera(cards);

  /** The juegos that leave the fewest points loose (then the fewest comodines loose). */
  function arrange(hand: Card[]): Arrangement {
    const n = hand.length;
    const melds: number[] = [];
    for (let mask = 1; mask < 1 << n; mask++) {
      const group = hand.filter((_, i) => mask & (1 << i));
      if (group.length >= 3 && isMeld(group)) melds.push(mask);
    }
    const memo = new Map<number, { points: number; jokers: number; chosen: number[] }>();
    const solve = (mask: number): { points: number; jokers: number; chosen: number[] } => {
      if (!mask) return { points: 0, jokers: 0, chosen: [] };
      const hit = memo.get(mask);
      if (hit) return hit;
      const low = 31 - Math.clz32(mask & -mask);
      const rest = solve(mask & ~(1 << low));
      let out = {
        points: rest.points + points(hand[low]),
        jokers: rest.jokers + (joker(hand[low]) ? 1 : 0),
        chosen: rest.chosen,
      };
      for (const m of melds) {
        if (!(m & (1 << low)) || (m & mask) !== m) continue;
        const sub = solve(mask & ~m);
        if (sub.points < out.points || (sub.points === out.points && sub.jokers < out.jokers))
          out = { points: sub.points, jokers: sub.jokers, chosen: [...sub.chosen, m] };
      }
      memo.set(mask, out);
      return out;
    };
    const best = solve((1 << n) - 1);
    const used = best.chosen.reduce((a, m) => a | m, 0);
    return {
      melds: best.chosen.map((m) => hand.filter((_, i) => m & (1 << i))),
      loose: hand.filter((_, i) => !(used & (1 << i))),
      points: best.points,
    };
  }

  /** The hand laid down when cutting with `card` from eight, if that cut is allowed (C6.1). */
  function cutWith(hand: Card[], card: Card): Arrangement | null {
    if (joker(card)) return null;
    const at = hand.indexOf(card);
    if (at < 0) return null;
    const laid = arrange(hand.filter((_, i) => i !== at));
    return laid.points <= MAX_CUT ? laid : null;
  }

  return { points, total, isPierna, isEscalera, isMeld, isChinchon, arrange, cutWith };
}

export const { points, total, isPierna, isEscalera, isMeld, isChinchon, arrange, cutWith } = juegos(
  {
    joker: (c) => c.suit === "comodin",
    jokerPoints: 20,
    numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  },
);
