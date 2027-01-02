/**
 * What the player has done towards each achievement, on this device
 * (docs/adr/2026-12-26-achievements-are-counted-on-the-phone.md). Storage can be missing or
 * blocked: it then lives for the session. It is sealed like the purse, since its levels pay matchsticks.
 */
import { DEVELOPER } from "$lib/flags";
import { sealed, unsealed } from "$lib/shop/seal";
import type { Deed } from "./levels";

/** The games remembered, so that opening a finished one again counts nothing. */
const REMEMBERED = 100;

export interface Book {
  /** `<game>.<achievement>` -> how much there is of it. */
  counts: Record<string, number>;
  /** For the ones that count different things (bots): which, so far. */
  met: Record<string, string[]>;
  /** The finished games counted, the newest last, and the levels each reached (`levelKey`). */
  games: [id: string, levels: string[]][];
}

const KEY = "achievements";
const fresh = (): Book => ({ counts: {}, met: {}, games: [] });
const texts = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((v) => typeof v === "string");
const count = (value: unknown): value is number => Number.isSafeInteger(value) && Number(value) > 0;

function only<T>(value: unknown, good: (v: unknown) => v is T): Record<string, T> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, T] => good(entry[1])),
  );
}

/** A book from its text: what can't be read is left out, and the rest is kept. */
export function parseBook(raw: string | null): Book {
  let data: Partial<Record<keyof Book, unknown>> | null = null;
  try {
    data = JSON.parse(raw ?? "null");
  } catch {
    // not ours
  }
  if (!data || typeof data !== "object") return fresh();
  return {
    counts: only(data.counts, count),
    met: only(data.met, texts),
    games: Array.isArray(data.games)
      ? data.games.filter((g) => Array.isArray(g) && typeof g[0] === "string" && texts(g[1]))
      : [],
  };
}

/** The book as it was stored; as with the purse, only the developer build takes one with no seal. */
export function openBook(raw: string | null, developer = DEVELOPER): Book {
  return parseBook(developer && raw?.startsWith("{") ? raw : unsealed(raw ?? ""));
}

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const book = $state<Book>(openBook(stored()));

function save(next: Book): void {
  Object.assign(book, next);
  try {
    localStorage.setItem(KEY, sealed(JSON.stringify(book)));
  } catch {
    // not kept; fine for this session
  }
}

/** The levels a finished game reached; null if it hasn't been counted. */
export const reachedIn = (id: string): string[] | null =>
  book.games.find(([game]) => game === id)?.[1] ?? null;

/** Count what a finished game did; `levels` says which levels the new counts reach. */
export function write(
  game: string,
  id: string,
  deeds: readonly Deed[],
  levels: (counts: Book["counts"]) => string[],
): void {
  const counts = { ...book.counts };
  const met = { ...book.met };
  for (const deed of deeds) {
    const key = `${game}.${deed.id}`;
    const before = counts[key] ?? 0;
    if ("add" in deed) counts[key] = before + deed.add;
    else if ("reach" in deed) counts[key] = Math.max(before, deed.reach);
    else {
      met[key] = [...new Set([...(met[key] ?? []), deed.meet])];
      counts[key] = met[key].length;
    }
  }
  const had = levels(book.counts);
  const now = levels(counts).filter((level) => !had.includes(level));
  save({
    counts,
    met,
    games: [...book.games, [id, now] as Book["games"][number]].slice(-REMEMBERED),
  });
}

/** For /dev. */
export const setCounts = (counts: Book["counts"]): void => save({ ...fresh(), counts });
