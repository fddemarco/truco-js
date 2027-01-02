/**
 * Pig's rules in a few lines, for the lessons to work their answers out
 * (docs/rulebook-pig.md; the engine, `backend/app/pig/`, is the referee).
 */
import type { Label } from "$lib/i18n.svelte";
import type { Card } from "$lib/learn/course";

/** What the letters spell, in each language: always seven (V8.1). */
export const WORDS: Label = { es: "CHANCHO", en: "PIGTAIL" };
export const HAND_SIZE = 4; // (V3.1)
export const RACE_MS = 5000; // (V6.3)

/** The cards in play: the four suits of one number per player (V1.1). */
export const deckSize = (players: number) => players * 4;

const counts = (hand: Card[]) => {
  const out = new Map<number, number>();
  for (const c of hand) out.set(c.number, (out.get(c.number) ?? 0) + 1);
  return out;
};

/** The number a hand holds all four of, or null (V5.1). */
export function fourOf(hand: Card[]): number | null {
  for (const [n, k] of counts(hand)) if (k === HAND_SIZE) return n;
  return null;
}

/** The numbers a hand holds the most of: what it should collect. */
export function collecting(hand: Card[]): number[] {
  const c = counts(hand);
  const best = Math.max(...c.values());
  return [...c].filter(([, k]) => k === best).map(([n]) => n);
}

/** Whether `card` is a sensible one to pass: not of a number the hand collects, and of a
 * number it holds as few of as any other (V4.1). */
export function goodPass(hand: Card[], card: Card): boolean {
  const keep = collecting(hand);
  if (keep.length === 1 && card.number === keep[0]) return false;
  const c = counts(hand);
  const others = hand.filter((x) => !(keep.length === 1 && x.number === keep[0]));
  const fewest = Math.min(...others.map((x) => c.get(x.number) ?? 0));
  return (c.get(card.number) ?? 0) === fewest;
}

/**
 * Who gets a letter once a hand is down (V6.2, V6.3): `times` are the ms after the first
 * hand each seat put theirs down, null for one that didn't in time. Every seat that didn't
 * gets one; if all did, the last.
 */
export function letterFor(times: (number | null)[]): number[] {
  const missed = times.flatMap((t, i) => (t === null ? [i] : []));
  if (missed.length) return missed;
  const last = Math.max(...(times as number[]));
  return times.flatMap((t, i) => (t === last ? [i] : []));
}

/** Letters still to go before a seat with `n` is the pig (V8.2). */
export const lettersLeft = (n: number) => WORDS.en.length - n;
