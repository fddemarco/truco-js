/** Pitches, chords and voicings: what a score's text means in MIDI note numbers. */

const LETTERS: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/** "f#4" or "bb3" as a MIDI note (c4 is 60). */
export function pitch(text: string): number {
  const m = /^([a-g])(##|bb|#|b)?(-?\d)$/.exec(text);
  if (!m) throw new Error(`not a note: "${text}"`);
  return LETTERS[m[1]] + accidental(m[2]) + (Number(m[3]) + 1) * 12;
}

const accidental = (sign = "") => [...sign].reduce((sum, s) => sum + (s === "#" ? 1 : -1), 0);

/** Each chord quality as semitones over its root, the root first. */
const QUALITIES: Record<string, readonly number[]> = {
  "": [0, 4, 7],
  "5": [0, 7],
  "6": [0, 4, 7, 9],
  "69": [0, 4, 7, 9, 14],
  "7": [0, 4, 7, 10],
  "7b9": [0, 4, 7, 10, 13],
  "7#5": [0, 4, 8, 10],
  "9": [0, 4, 7, 10, 14],
  "13": [0, 4, 10, 14, 21],
  "7sus4": [0, 5, 7, 10],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  add9: [0, 4, 7, 14],
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  m: [0, 3, 7],
  m6: [0, 3, 7, 9],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 10, 14],
  mmaj7: [0, 3, 7, 11],
  m7b5: [0, 3, 6, 10],
  dim: [0, 3, 6],
  dim7: [0, 3, 6, 9],
  aug: [0, 4, 8],
};

export interface Chord {
  name: string;
  /** Pitch class of the root, and of the lowest note when it is another ("Am/G"). */
  root: number;
  bass: number;
  /** Semitones over the root. */
  tones: readonly number[];
}

export function chord(name: string): Chord {
  const m = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(name);
  const tones = m && QUALITIES[m[3]];
  if (!m || !tones) throw new Error(`not a chord: "${name}"`);
  const at = (letter: string, sign: string) =>
    (LETTERS[letter.toLowerCase()] + accidental(sign) + 12) % 12;
  const root = at(m[1], m[2]);
  return { name, root, bass: m[4] ? at(m[4], m[5]) : root, tones };
}

export const classes = (c: Chord): number[] => c.tones.map((t) => (c.root + t) % 12);

/** The note of pitch class `pc` nearest to `near`. */
export function nearest(pc: number, near: number): number {
  const up = (((pc - near) % 12) + 12) % 12;
  return up <= 6 ? near + up : near + up - 12;
}

/**
 * `size` of the chord's notes in close position inside `range`, moving as little as possible
 * from the last voicing, as a hand would. A chord with more notes than fit leaves its root to
 * the bass, then its fifth.
 */
export function voicing(
  c: Chord,
  size: number,
  range: readonly [number, number],
  last: readonly number[] | null,
): number[] {
  let pcs = [...new Set(classes(c))];
  if (pcs.length > size) pcs = pcs.filter((pc) => pc !== c.root);
  if (pcs.length > size) pcs = pcs.filter((pc) => pc !== (c.root + 7) % 12);
  const middle = (range[0] + range[1]) / 2;
  let best: number[] = [];
  let cost = Infinity;
  for (let low = range[0]; low <= range[1]; low++) {
    if (!pcs.includes(low % 12)) continue;
    const notes: number[] = [];
    for (let n = low; notes.length < size && n < low + 30; n++) {
      if (pcs.includes(n % 12)) notes.push(n);
    }
    const centre = notes.reduce((a, b) => a + b, 0) / notes.length;
    const moved = last ? notes.reduce((sum, n, i) => sum + Math.abs(n - (last[i] ?? n)), 0) : 0;
    const outside = Math.max(0, notes[notes.length - 1] - range[1]);
    const total = moved + Math.abs(centre - middle) * (last ? 0.35 : 1) + outside * 4;
    if (total < cost) [best, cost] = [notes, total];
  }
  return best;
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const SCALES: Record<string, readonly number[]> = {
  major: MAJOR,
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  pentatonic: [0, 2, 4, 7, 9],
};

/** A note `steps` along the scale of `key` ("A minor"): the second voice of a melody. */
export function along(note: number, steps: number, key: string): number {
  const [tonic, mode] = key.split(" ");
  const root = chord(tonic).root;
  const scale = SCALES[mode];
  if (!scale) throw new Error(`not a key: "${key}"`);
  const inKey = (n: number) => scale.includes((((n - root) % 12) + 12) % 12);
  let left = Math.abs(steps);
  let n = note;
  while (left > 0) {
    n += Math.sign(steps);
    if (inKey(n)) left--;
  }
  return n;
}
