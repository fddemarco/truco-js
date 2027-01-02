/**
 * What a table takes from outside its game: chance, the clock, secret tokens and the log. They are
 * all here so that a test can fix them and get the same game every time (`withLuck`).
 */
import type { Level } from "$lib/log";

export interface Rng {
  /** From 0 to 1, without the 1. */
  random(): number;
  /** A whole number from 0 to n - 1. */
  below(n: number): number;
}

interface Luck {
  rng: Rng;
  /** Epoch ms. */
  now(): number;
  /** `bytes` of chance as text that fits in an address. */
  token(bytes: number): string;
  log(level: Level, event: string, fields: Record<string, unknown>): void;
}

const real: Luck = {
  rng: {
    random: () => Math.random(),
    below: (n) => Math.floor(Math.random() * n),
  },
  now: () => Date.now(),
  token(bytes) {
    const data = crypto.getRandomValues(new Uint8Array(bytes));
    return btoa(String.fromCharCode(...data))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replaceAll("=", "");
  },
  log: () => {},
};

export const luck: Luck = { ...real };

/** Replaces some of it; with nothing, all is as it was. */
export const withLuck = (given: Partial<Luck> = {}): void => void Object.assign(luck, real, given);

export const choice = <T>(rng: Rng, list: readonly T[]): T => list[rng.below(list.length)];

/** In place, from the last one down. */
export function shuffle<T>(rng: Rng, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.below(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** `n` different ones, in the order they came out. */
export function sample<T>(rng: Rng, list: readonly T[], n: number): T[] {
  const pool = [...list];
  return Array.from({ length: n }, (_, i) => {
    const j = rng.below(pool.length - i);
    const drawn = pool[j];
    pool[j] = pool[pool.length - i - 1];
    return drawn;
  });
}
