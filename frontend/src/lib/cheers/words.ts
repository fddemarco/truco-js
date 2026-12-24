/**
 * What the app shouts after a great play (CheerBurst.svelte): one set of words, shared by the
 * games. They are the brand's own, written and said in English in every language.
 */
export type Level = 1 | 2 | 3;
/** What a game says of a move: 0 shows nothing, and most moves are that. */
export type Score = 0 | Level;

export const WORDS = {
  1: ["Spicy", "Hot"],
  2: ["Fire", "Fireball", "Exhaust"],
  3: ["Inferno"],
} as const satisfies Record<Level, readonly string[]>;
export type Word = (typeof WORDS)[Level][number];

/** Any of a level's words. `random` is from 0 to 1, without the 1. */
export const pick = (level: Level, random = Math.random()): Word =>
  WORDS[level][Math.floor(random * WORDS[level].length)];

/** How long a word stays at the normal pace, in ms: the greater the play, the longer. */
const SHOW_MS = { 1: 2800, 2: 3200, 3: 4000 };
/** Never too quick to read, or to hear, however fast the player has the animations. */
const READ_MS = { 1: 1700, 2: 1900, 3: 2300 };
export const showMs = (level: Level, pace: number): number =>
  Math.max(READ_MS[level], SHOW_MS[level] * pace);

/** After a word, only a better play earns another for this long, so they stay special. */
export const REST_MS = 45_000;
