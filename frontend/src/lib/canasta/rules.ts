/**
 * Canasta's rules in a few lines, for the table to say what a selection of cards does before it
 * is sent and for the lessons to work their answers out (docs/reglamento-canasta.md; the
 * engine, `backend/app/canasta/`, is the referee).
 */
import type { Card, Lay } from "./types";

export const CANASTA = 7;
export const MAX_WILDS = 3;

export const isJoker = (c: Card) => c.suit === "joker";
/** A comodín: a joker or a two (K1.2). */
export const isWild = (c: Card) => isJoker(c) || c.number === 2;
export const isRed = (c: Card) => c.suit === "heart" || c.suit === "diamond";
export const isRedThree = (c: Card) => !isJoker(c) && c.number === 3 && isRed(c);
export const isBlackThree = (c: Card) => !isJoker(c) && c.number === 3 && !isRed(c);

/** What a card is worth (K1.3). */
export function value(c: Card): number {
  if (isJoker(c)) return 50;
  if (c.number <= 2) return 20;
  return c.number >= 8 ? 10 : 5;
}
export const total = (cards: readonly Card[]) => cards.reduce((n, c) => n + value(c), 0);

export type Problem = "number" | "cards" | "naturals" | "wilds" | "threes";

/** Why these cards can't be a juego of `number`, or null if they can (K6.1, K6.2). */
export function problem(number: number, cards: readonly Card[]): Problem | null {
  const wilds = cards.filter(isWild).length;
  if (cards.some((c) => !isWild(c) && c.number !== number)) return "number";
  if (number === 3 && (wilds || cards.some(isRedThree))) return "threes"; // (K8.5)
  if (cards.length - wilds < 2) return "naturals";
  if (wilds > MAX_WILDS) return "wilds";
  return cards.length < 3 ? "cards" : null;
}

/** What a juego's canasta is worth: 0 with fewer than seven cards (K6.4, K10.2). */
export function bonus(cards: readonly Card[]): number {
  if (cards.length < CANASTA) return 0;
  return cards.some(isWild) ? 300 : 500;
}

/** The points a side opens with, by its score (K6.5). */
export function minimum(score: number): number {
  if (score < 0) return 15;
  if (score < 1500) return 50;
  return score < 3000 ? 90 : 120;
}

/** What red threes are worth to a side (K4.2, K4.3). */
export function redThrees(count: number, opened: boolean): number {
  const points = count === 4 ? 800 : count * 100;
  return opened ? points : -points;
}

/**
 * Whether a hand can take a pozo by its top card (K7.2 to K7.4). `frozen` holds for a side
 * that hasn't opened too; `meld` is whether the side has a juego of that number.
 */
export function canTake(
  top: Card,
  hand: readonly Card[],
  { frozen = false, meld = false }: { frozen?: boolean; meld?: boolean } = {},
): boolean {
  if (isWild(top) || top.number === 3) return false;
  const twins = hand.filter((c) => !isWild(c) && c.number === top.number).length;
  if (twins >= 2) return true;
  return !frozen && (meld || (twins === 1 && hand.some(isWild)));
}

/** Why a selection isn't something to lay down: a rule, or a comodín without a clear juego. */
export type Why = Problem | "pickWild" | "oneByOne";

/**
 * The juegos a selection makes, given the ones the side has (`melds`, by number): one per
 * number, the comodines in the only one, or the only one that needs them, or `onto` one that
 * was picked. Else why not (null: nothing is selected).
 */
export function readLays(
  selected: readonly Card[],
  melds: ReadonlyMap<number, readonly Card[]>,
  onto: number | null = null,
): { lays: Lay[] | null; why: Why | null } {
  const no = (why: Why | null) => ({ lays: null, why });
  if (!selected.length) return no(null);
  const wilds = selected.filter(isWild);
  const naturals = selected.filter((c) => !isWild(c));
  if (naturals.some((c) => c.number === 3)) return no("threes"); // (K8.5): the cut lays them
  const lays: Lay[] = [...new Set(naturals.map((c) => c.number))].map((number) => ({
    number,
    cards: naturals.filter((c) => c.number === number),
  }));
  const wrong = (lay: Lay) => problem(lay.number, [...(melds.get(lay.number) ?? []), ...lay.cards]);
  if (wilds.length) {
    if (onto !== null && !lays.some((lay) => lay.number === onto))
      lays.push({ number: onto, cards: [] });
    if (!lays.length) return no("pickWild");
    const short = lays.filter((lay) => wrong(lay) !== null);
    const target =
      onto !== null
        ? lays.find((lay) => lay.number === onto)
        : lays.length === 1
          ? lays[0]
          : short.length === 1
            ? short[0]
            : null;
    if (!target) return no("oneByOne");
    target.cards = [...target.cards, ...wilds];
  }
  const why = lays.map(wrong).find((x) => x !== null) ?? null;
  return why ? no(why) : { lays, why: null };
}

/** Cards from codes: `Kp` the K of picas, c corazones, d diamantes, t tréboles, `*` a joker. */
export function cards(codes: string): Card[] {
  const suits: Record<string, string> = { p: "spade", c: "heart", d: "diamond", t: "club" };
  const faces: Record<string, number> = { A: 1, J: 11, Q: 12, K: 13 };
  return codes.split(/\s+/).map((code) => {
    if (code === "*") return { number: 1, suit: "joker" };
    const suit = suits[code.slice(-1)];
    const number = faces[code.slice(0, -1)] ?? Number(code.slice(0, -1));
    if (!suit || !(number >= 1 && number <= 13)) throw new Error(`bad card code ${code}`);
    return { number, suit };
  });
}
