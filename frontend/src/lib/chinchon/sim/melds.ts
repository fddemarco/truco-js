/**
 * Chinchón's cards and melds for the bots and the lab: a port of `backend/app/chinchon/cards.py`
 * and `melds.py` (the spec), down to their tie-breaks, so `sim.test.ts` can replay the games
 * `make golden` records. Plain Node TypeScript: relative imports only.
 *
 * Card ids: suit x 12 + number - 1 (sword, club, coin, cup; the backend's suit order), and
 * 48, 49 for the two jokers. Conga's, which are worth more, are 50, 51 and, in a deck with none
 * painted, 52: the ace of coins. Rules cited as (C5.2) are in docs/rulebook-chinchon.md.
 */

export type DeckSize = 40 | 48 | 50;

export const JOKERS = [48, 49] as const;
export const JOKER_POINTS = 20; // a joker left in hand (C1.3)
const CONGA_JOKERS = [50, 51] as const;
const CONGA_ACE = 52; // (K1.1)
const ACE_OF_COINS = 24;
const CONGA_JOKER_POINTS = 25; // (K1.3)
export const MIN_MELD = 3; // (C5.1)
export const MAX_GROUP = 4; // (C5.3)

export const isJoker = (c: number) => c >= 48;
export const numberOf = (c: number) => (c % 12) + 1;
export const suitOf = (c: number) => (c / 12) | 0;

const SUITS = ["sword", "club", "coin", "cup"] as const;
/** A card as the API says it: a joker is of the suit `joker`, with the number 1 or 2. */
export const cardOf = (c: number) => {
  if (c === CONGA_ACE) return { number: 1, suit: "coin" as const };
  if (isJoker(c)) return { number: (c % 2) + 1, suit: "joker" as const };
  return { number: numberOf(c), suit: SUITS[suitOf(c)] };
};
/** And back, for chinchón. */
export const pieceId = (c: { number: number; suit: string }) =>
  c.suit === "joker"
    ? 47 + c.number
    : (SUITS as readonly string[]).indexOf(c.suit) * 12 + c.number - 1;

/** What a card left in hand adds up (C1.3). */
export const points = (c: number) => {
  if (!isJoker(c)) return numberOf(c);
  return c < CONGA_JOKERS[0] ? JOKER_POINTS : CONGA_JOKER_POINTS;
};

const NUMBERS_48 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
const NUMBERS_40 = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;

/** The numbers in run order (C1.2): in the 40-card deck the 10 follows the 7. */
export type Order = readonly number[];
export const order = (size: DeckSize): Order => (size === 40 ? NUMBERS_40 : NUMBERS_48);

/** A number's place in the run order, or -1 when the deck has no such number. */
function placeIn(numbers: Order, n: number): number {
  return numbers.length === 12 ? n - 1 : numbers.indexOf(n);
}

/** The cards of a deck size, suit by suit, then the jokers (C1.1); or with conga's (K1.1). */
export function deck(size: DeckSize, conga = false): number[] {
  const cards: number[] = [];
  for (let s = 0; s < 4; s++) for (const n of order(size)) cards.push(s * 12 + n - 1);
  if (size === 50) cards.push(...(conga ? CONGA_JOKERS : JOKERS));
  else if (conga) cards[cards.indexOf(ACE_OF_COINS)] = CONGA_ACE;
  return cards;
}

// The backend sorts a hand by (number, suit's name, joker index), jokers first.
const SUIT_NAME_RANK = [3, 0, 1, 2]; // sword, club, coin, cup -> alphabetical
const sortKey = (c: number) =>
  isJoker(c) ? c - 47 : numberOf(c) * 10 + SUIT_NAME_RANK[suitOf(c)] + 3;
export const byKey = (a: number, b: number) => sortKey(a) - sortKey(b);

/** Three or four of the same number (C5.3), one joker at most (C5.4). */
export function isGroup(cards: readonly number[]): boolean {
  if (cards.length < MIN_MELD || cards.length > MAX_GROUP) return false;
  let jokers = 0;
  let n = -1;
  for (const c of cards) {
    if (isJoker(c)) {
      if (++jokers > 1) return false;
    } else if (n < 0) n = numberOf(c);
    else if (numberOf(c) !== n) return false;
  }
  return n >= 0;
}

/** Three or more in a row of one suit (C5.2), ace only at the bottom (C1.2); a joker fills
 * a gap or an end (C5.4). */
export function isRun(cards: readonly number[], numbers: Order): boolean {
  if (cards.length < MIN_MELD) return false;
  let jokers = 0;
  let suit = -1;
  let lo = 99;
  let hi = -1;
  let seen = 0;
  let naturals = 0;
  for (const c of cards) {
    if (isJoker(c)) {
      if (++jokers > 1) return false;
      continue;
    }
    if (suit < 0) suit = suitOf(c);
    else if (suitOf(c) !== suit) return false;
    const p = placeIn(numbers, numberOf(c));
    if (p < 0 || seen & (1 << p)) return false;
    seen |= 1 << p;
    naturals++;
    if (p < lo) lo = p;
    if (p > hi) hi = p;
  }
  if (!naturals) return false;
  const span = hi - lo + 1;
  const gaps = span - naturals;
  // A joker not in a gap goes at an end, which must still be in the deck.
  return gaps <= jokers && span + (jokers - gaps) <= numbers.length;
}

export const isMeld = (cards: readonly number[], numbers: Order) =>
  isGroup(cards) || isRun(cards, numbers);

/** Seven cards in one run with no joker (C7.3). */
export const isChinchon = (cards: readonly number[], numbers: Order) =>
  cards.length === 7 && !cards.some(isJoker) && isRun(cards, numbers);

/** Every `size`-subset of 0..n-1 as a bitmask, in itertools.combinations order. */
function combinations(n: number, size: number, out: number[], start = 0, mask = 0): number[] {
  if (size === 0) {
    out.push(mask);
    return out;
  }
  for (let i = start; i <= n - size; i++) combinations(n, size - 1, out, i + 1, mask | (1 << i));
  return out;
}
const COMBOS: number[][][] = Array.from({ length: 12 }, (_, n) =>
  Array.from({ length: n + 1 }, (_, size) => combinations(n, size, [])),
);

const pick = (cards: readonly number[], mask: number) => cards.filter((_, i) => mask & (1 << i));
const sum = (cards: readonly number[]) => cards.reduce((a, c) => a + points(c), 0);

/** A hand laid down: its melds and what is left (the cards that count, C7.1). */
export type Arrangement = { melds: number[][]; loose: number[]; points: number };

const cache = new Map<string, Arrangement>();

/** The melds that leave the fewest points loose (then the fewest jokers). */
export function arrange(hand: readonly number[], numbers: Order): Arrangement {
  const cards = [...hand].sort(byKey);
  const key = `${numbers.length}:${cards.join(",")}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const n = cards.length;
  const melds: number[] = [];
  for (let size = MIN_MELD; size <= n; size++)
    for (const m of COMBOS[n][size]) if (isMeld(pick(cards, m), numbers)) melds.push(m);
  // best[mask]: points left, jokers left, the melds chosen (deepest first, as Python's).
  const best: ([number, number, number[]] | undefined)[] = new Array(1 << n);
  best[0] = [0, 0, []];
  const solve = (mask: number): [number, number, number[]] => {
    const known = best[mask];
    if (known) return known;
    const low = 31 - Math.clz32(mask & -mask);
    const rest = solve(mask & ~(1 << low));
    let out: [number, number, number[]] = [
      rest[0] + points(cards[low]),
      rest[1] + (isJoker(cards[low]) ? 1 : 0),
      rest[2],
    ];
    for (const m of melds) {
      if (m & (1 << low) && (m & mask) === m) {
        const sub = solve(mask & ~m);
        if (sub[0] < out[0] || (sub[0] === out[0] && sub[1] < out[1]))
          out = [sub[0], sub[1], [...sub[2], m]];
      }
    }
    best[mask] = out;
    return out;
  };
  const [, , chosen] = solve((1 << n) - 1);
  let used = 0;
  for (const m of chosen) used |= m;
  const loose = pick(cards, ~used);
  const result = { melds: chosen.map((m) => pick(cards, m)), loose, points: sum(loose) };
  if (cache.size > 200_000) cache.clear();
  cache.set(key, result);
  return result;
}

/** A player's hand at the end: their own melds, the cards laid off on others' melds (C6.3)
 * and what is left. */
export type LaidDown = { melds: number[][]; laidOff: number[]; loose: number[]; points: number };

/** Lay as many of `cards` as fit on the melds in `table` (changed in place), a card at a time
 * until none fits; a joker is never laid off (C5.4). Runs first. Returns the cards laid
 * off. */
export function layOff(table: number[][], cards: readonly number[], numbers: Order): number[] {
  const laid: number[] = [];
  const left = cards.filter((c) => !isJoker(c));
  let progress = true;
  while (progress) {
    progress = false;
    for (const card of [...left].sort((a, b) => numberOf(b) - numberOf(a))) {
      const target =
        table.find((m) => isRun([...m, card], numbers)) ?? table.find((m) => isGroup([...m, card]));
      if (target) {
        target.push(card);
        laid.push(card);
        left.splice(left.indexOf(card), 1);
        progress = true;
      }
    }
  }
  return laid;
}

/** A player laying down after a cut (C6.3): their own melds and lay-offs on `table`, whichever
 * leaves the fewest points. The melds chosen join `table`. */
export function layDown(hand: readonly number[], table: number[][], numbers: Order): LaidDown {
  const cards = [...hand].sort(byKey);
  const n = cards.length;
  let best: LaidDown | undefined;
  let bestTable: number[][] = table;
  for (let size = 0; size <= n; size++) {
    for (const keep of COMBOS[n][size]) {
      const own = arrange(pick(cards, keep), numbers);
      if (own.loose.length) continue; // another choice covers these cards
      const rest = pick(cards, ~keep);
      const trial = table.map((m) => [...m]);
      const laidOff = layOff(trial, rest, numbers);
      const loose = rest.filter((c) => !laidOff.includes(c));
      const points = sum(loose);
      if (!best || points < best.points) {
        best = { melds: own.melds.map((m) => [...m]), laidOff, loose, points };
        bestTable = trial;
      }
    }
  }
  table.splice(0, table.length, ...bestTable, ...best!.melds);
  return best!;
}
