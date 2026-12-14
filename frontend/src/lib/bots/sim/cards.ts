/**
 * Cards as small ints, for the bots' simulator: id = suit x 10 + number index, in the
 * backend's `new_deck()` order (espada, basto, oro, copa; 1-7, 10-12). Every property is a
 * table lookup.
 */

export const DECK_SIZE = 40;
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12] as const;
export const SUITS = ["espada", "basto", "oro", "copa"] as const;
export type SuitName = (typeof SUITS)[number];

/** Truco hierarchy (Anexo A): 14 = 1 de espadas ... 1 = any 4. */
export const RANK = new Int8Array(DECK_SIZE);
/** Envido value: 1-7 their number, figuras 0 (11.1). */
export const ENVIDO = new Int8Array(DECK_SIZE);
export const SUIT = new Int8Array(DECK_SIZE);
export const NUMBER = new Int8Array(DECK_SIZE);

const BY_NUMBER: Record<number, number> = {
  3: 10,
  2: 9,
  1: 8,
  12: 7,
  11: 6,
  10: 5,
  7: 4,
  6: 3,
  5: 2,
  4: 1,
};

for (let s = 0; s < 4; s++) {
  for (let i = 0; i < 10; i++) {
    const id = s * 10 + i;
    const n = NUMBERS[i];
    SUIT[id] = s;
    NUMBER[id] = n;
    ENVIDO[id] = n >= 10 ? 0 : n;
    RANK[id] = BY_NUMBER[n];
  }
}
RANK[cardId(1, "espada")] = 14;
RANK[cardId(1, "basto")] = 13;
RANK[cardId(7, "espada")] = 12;
RANK[cardId(7, "oro")] = 11;

export function cardId(number: number, suit: SuitName): number {
  return SUITS.indexOf(suit) * 10 + NUMBERS.indexOf(number as (typeof NUMBERS)[number]);
}

/** Envido points of three cards, no flor: with three of a suit the best two count (1.6, 11.1). */
export function tanto(a: number, b: number, c: number): number {
  let best = ENVIDO[a];
  if (ENVIDO[b] > best) best = ENVIDO[b];
  if (ENVIDO[c] > best) best = ENVIDO[c];
  if (SUIT[a] === SUIT[b] && 20 + ENVIDO[a] + ENVIDO[b] > best) best = 20 + ENVIDO[a] + ENVIDO[b];
  if (SUIT[a] === SUIT[c] && 20 + ENVIDO[a] + ENVIDO[c] > best) best = 20 + ENVIDO[a] + ENVIDO[c];
  if (SUIT[b] === SUIT[c] && 20 + ENVIDO[b] + ENVIDO[c] > best) best = 20 + ENVIDO[b] + ENVIDO[c];
  return best;
}

export function cardName(id: number): string {
  return `${NUMBER[id]}-${SUITS[SUIT[id]]}`;
}
