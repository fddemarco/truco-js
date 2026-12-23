/**
 * What a poker hand is worth (docs/reglamento-poker.md, H7.2 and H8), for the lessons: the
 * table's comes from the server, whose `backend/app/poker/hands.py` is the rule. `hands.json`
 * keeps the two in agreement.
 */
import { ENGLISH_NUMBERS, ENGLISH_SUITS, type EnglishSuit } from "$lib/englishCards";
import type { Card, HandKind } from "./types";

/** From the lowest to the highest (H8). */
export const KINDS: readonly HandKind[] = [
  "carta_alta",
  "par",
  "doble_par",
  "pierna",
  "escalera",
  "color",
  "full",
  "poker",
  "escalera_color",
  "escalera_real",
];

const ACE = 14;
const LETTERS: Record<string, number> = { A: 1, J: 11, Q: 12, K: 13 };
const SUITS: Record<string, EnglishSuit> = { s: "spade", h: "heart", d: "diamond", c: "club" };

/** Cards from codes: `As 10h Kd 2c`. */
export function cards(codes: string): Card[] {
  return codes.split(" ").map((code) => {
    const number = LETTERS[code.slice(0, -1)] ?? Number(code.slice(0, -1));
    const suit = SUITS[code.slice(-1)];
    if (!suit || !(number >= 1 && number <= 13)) throw new Error(`bad card code ${code}`);
    return { number, suit };
  });
}

/** The kind's place in KINDS, then the values that break a tie, the most important first. */
type Worth = number[];

function worthOfFive(five: readonly Card[]): Worth {
  const count = new Map<number, number>();
  for (const c of five) {
    const v = c.number === 1 ? ACE : c.number;
    count.set(v, (count.get(v) ?? 0) + 1);
  }
  let values = [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)! || b - a);
  const shape = values.map((v) => count.get(v)).join("");
  const flush = five.every((c) => c.suit === five[0].suit);
  const wheel = values.join() === [ACE, 5, 4, 3, 2].join();
  const straight = wheel || (shape === "11111" && values[0] - values[4] === 4);
  if (wheel) values = [5, 4, 3, 2, 1];
  const kind: HandKind =
    straight && flush
      ? values[0] === ACE
        ? "escalera_real"
        : "escalera_color"
      : shape === "41"
        ? "poker"
        : shape === "32"
          ? "full"
          : flush
            ? "color"
            : straight
              ? "escalera"
              : shape === "311"
                ? "pierna"
                : shape === "221"
                  ? "doble_par"
                  : shape === "2111"
                    ? "par"
                    : "carta_alta";
  return [KINDS.indexOf(kind), ...values];
}

function compareWorth(a: Worth, b: Worth): number {
  const i = a.findIndex((x, k) => x !== b[k]);
  return i < 0 ? 0 : a[i] - b[i];
}

const fives = (of: readonly Card[], n = 5): Card[][] =>
  n === 0 ? [[]] : of.flatMap((c, i) => fives(of.slice(i + 1), n - 1).map((rest) => [c, ...rest]));

/** The best five of five to seven cards (H7.2). */
const worth = (of: readonly Card[]): Worth =>
  fives(of)
    .map(worthOfFive)
    .reduce((best, x) => (compareWorth(x, best) > 0 ? x : best));

/** Above zero when `a` wins, below when `b` does, zero for a tie (H8.10). */
export const compare = (a: readonly Card[], b: readonly Card[]): number =>
  compareWorth(worth(a), worth(b));

export const kindOf = (of: readonly Card[]): HandKind => KINDS[worth(of)[0]];

/** The cards still unseen that make at least `kind` with these. */
export function outs(seen: readonly Card[], kind: HandKind): Card[] {
  return ENGLISH_SUITS.flatMap((suit) => ENGLISH_NUMBERS.map((number) => ({ number, suit })))
    .filter((c) => !seen.some((s) => s.number === c.number && s.suit === c.suit))
    .filter((c) => KINDS.indexOf(kindOf([...seen, c])) >= KINDS.indexOf(kind));
}

/** How often a call has to win to pay for itself, in %: `pot` already has the rival's bet. */
export const oddsNeeded = (call: number, pot: number): number =>
  Math.round((100 * call) / (pot + call));
