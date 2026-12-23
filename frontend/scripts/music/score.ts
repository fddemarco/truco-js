/**
 * How a song is written: a band, and sections one after another. A section has its chords and,
 * for each player, a melody in text or a pattern that follows the chords. `perform.ts` plays it.
 *
 * - **Chords**: `"Am | E7 | Dm G7 | C"`, bars between `|`; the chords of a bar share it evenly.
 * - **A melody**: notes with a length, `"a4/8 b4 c5/4. | r/4 e5"`. The length stays until it
 *   changes: 1, 2, 4, 8, 16, 32, dotted (`4.`), a triplet's (`8t`) or tied (`2+8`). `r` rests
 *   and `c5&e5` sounds together. After the pitch: `'` short, `^` accented, `~` a mordent,
 *   `` ` `` a grace note from below, `=` tremolo.
 * - **A pattern**: a bar in equal steps, as many as there are characters; several bars between
 *   `|`, over and over. `-` holds the step before and `.` is silence.
 */
import type { Instrument } from "./band.ts";

export interface Player {
  plays: Instrument;
  /** Decibels louder or softer than their place in the band (`PLACE`, render.ts). */
  gain?: number;
  /** Where they sit, −1 left to 1 right. */
  pan?: number;
  /** How much room is heard around them, 0 to 1. */
  room?: number;
  /** Octaves up or down from what is written. */
  octave?: number;
}

/** Chord hits: `x`, `X` accented, `u` a lighter upstroke; `B` the root and `F` the fifth, low; `1`-`6` one note of the chord, from below. */
export interface Comp {
  kind: "comp";
  steps: string;
  /** How many notes, between which two. */
  size: number;
  range: readonly [string, string];
  /** Notes ring until the player's next one, as open strings do. */
  ring: boolean;
}
/** A bass: `R` root, `r` an octave up, `3` `5` `6` `7` of the chord, `L` the fifth below, `a` and `A` a semitone under and over the next root, `n` the next root, early. */
export interface Bass {
  kind: "bass";
  steps: string;
  low: string;
}
/** Drums: a pattern per drum: `x`, `X` accented, `o` barely touched. */
export interface Drums {
  kind: "drums";
  steps: Partial<Record<Drum, string>>;
}
/** A melody with a second voice some steps of the scale away. */
export interface Duet {
  kind: "duet";
  tune: string;
  steps: number;
  key: string;
}
export type Part = string | Comp | Bass | Drums | Duet;

export interface Section {
  chords: string;
  /** What each player does; whoever isn't here rests. */
  parts: Record<string, Part>;
  /** Loudness of the whole section, 1 as written. */
  level?: number;
  /** Slows down over its last bars, this many. */
  slowing?: number;
}

export interface Song {
  title: string;
  /** Quarter notes a minute, and in a bar (3 for 6/8). */
  tempo: number;
  bar: number;
  /** Where an off-beat falls: 0.5 straight, 0.66 a full shuffle; `swingOf` the beat it splits, in quarters (1). */
  swing?: number;
  swingOf?: number;
  /** Bars that belong to no chord on purpose (blue notes, clusters) aren't reported. */
  loose?: boolean;
  band: Record<string, Player>;
  form: Section[];
}

export const comp = (
  steps: string,
  { size = 4, range = ["e3", "g4"], ring = false }: Partial<Omit<Comp, "kind" | "steps">> = {},
): Comp => ({ kind: "comp", steps, size, range, ring });
export const bass = (steps: string, low = "e1"): Bass => ({ kind: "bass", steps, low });
export const drums = (steps: Drums["steps"]): Drums => ({ kind: "drums", steps });
export const duet = (tune: string, key: string, steps = -2): Duet => ({
  kind: "duet",
  tune,
  steps,
  key,
});

/** The drums of a General MIDI kit, by note. */
export const DRUMS = {
  kick: 36,
  rim: 37,
  snare: 38,
  clap: 39,
  tomLow: 45,
  tomMid: 47,
  tomHigh: 50,
  hat: 42,
  pedal: 44,
  open: 46,
  crash: 49,
  ride: 51,
  bell: 53,
  tambourine: 54,
  splash: 55,
  cowbell: 56,
  bongoHigh: 60,
  bongoLow: 61,
  congaMute: 62,
  congaHigh: 63,
  congaLow: 64,
  timbaleHigh: 65,
  timbaleLow: 66,
  agogoHigh: 67,
  agogoLow: 68,
  cabasa: 69,
  maracas: 70,
  guiroShort: 73,
  guiroLong: 74,
  claves: 75,
  blockHigh: 76,
  blockLow: 77,
  triangleMute: 80,
  triangle: 81,
  shaker: 82,
  castanets: 85,
} as const;
export type Drum = keyof typeof DRUMS;

/** The last bar: everyone lands on the chord and lets it ring. */
export const landing = (chords: string, parts: Section["parts"]): Section => ({
  chords,
  parts,
  level: 0.92,
});
