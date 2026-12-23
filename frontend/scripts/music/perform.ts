/**
 * Plays a score: works out every note's moment, length and strength as a player would (small
 * delays, phrases that breathe, swing, strummed chords), as events for `render.ts`. The same
 * score always gives the same performance: the chance comes from the song's name.
 */
import { voiceOf } from "./band.ts";
import { DRUMS, type Bass, type Comp, type Drums, type Part, type Song } from "./score.ts";
import { along, chord, classes, nearest, pitch, voicing, type Chord } from "./theory.ts";

/** A note in quarters from the song's start; `strength` is a MIDI velocity. */
interface Note {
  player: string;
  at: number;
  length: number;
  note: number;
  strength: number;
  /** Seconds after its moment: a strum's strings, a grace note's main note. */
  late?: number;
}
export interface Event {
  /** Seconds from the start. */
  time: number;
  type: "on" | "off" | "control";
  /** The note, or the controller's number. */
  a: number;
  b: number;
}
export interface Performance {
  /** What each player plays, in order. */
  players: Record<string, Event[]>;
  seconds: number;
  /** What may sound wrong: long notes that rub against their chord. */
  warnings: string[];
}

const EXPRESSION = 11;
const VIBRATO = 1;

function chance(seed: string) {
  let state = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  const uniform = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  /** Around zero, rarely past ±2. */
  return () => uniform() + uniform() + uniform() + uniform() - 2;
}

const bars = (text: string) =>
  text
    .split("|")
    .map((b) => b.trim())
    .filter(Boolean);

interface Harmony {
  bars: number;
  at(beat: number): Chord;
  /** The chord after the one at `beat`, and when that one ends. */
  next(beat: number): Chord;
  end(beat: number): number;
}
function harmony(text: string, bar: number): Harmony {
  const spans = bars(text).flatMap((b, i) => {
    const names = b.split(/\s+/);
    return names.map((name, j) => ({
      from: (i + j / names.length) * bar,
      to: (i + (j + 1) / names.length) * bar,
      chord: chord(name),
    }));
  });
  const index = (beat: number) => {
    const i = spans.findIndex((s) => beat < s.to - 1e-6);
    return i < 0 ? spans.length - 1 : i;
  };
  return {
    bars: bars(text).length,
    at: (beat) => spans[index(beat)].chord,
    next: (beat) => (spans[index(beat) + 1] ?? spans[0]).chord,
    end: (beat) => spans[index(beat)].to,
  };
}

/** A length in quarters: "8", "4.", "8t", "2+8". */
function lengthOf(text: string): number {
  return text.split("+").reduce((sum, part) => {
    const m = /^(\d+)(\.|t)?$/.exec(part);
    if (!m) throw new Error(`not a length: "${text}"`);
    return sum + (4 / Number(m[1])) * (m[2] === "." ? 1.5 : m[2] === "t" ? 2 / 3 : 1);
  }, 0);
}

interface Sung {
  at: number;
  length: number;
  notes: number[];
  marks: string;
}
/** A melody's notes. */
function melody(text: string, bar: number) {
  const out: Sung[] = [];
  let length = 1;
  const all = bars(text);
  all.forEach((b, i) => {
    let at = 0;
    for (const token of b.split(/\s+/)) {
      const m = /^(r|[a-g][#b]*-?\d(?:&[a-g][#b]*-?\d)*)(['^~`=]*)(?:\/([\d.t+]+))?$/.exec(token);
      if (!m) throw new Error(`not a note: "${token}" in "${b}"`);
      if (m[3]) length = lengthOf(m[3]);
      if (m[1] !== "r") {
        out.push({ at: i * bar + at, length, notes: m[1].split("&").map(pitch), marks: m[2] });
      }
      at += length;
    }
    if (Math.abs(at - bar) > 0.01)
      throw new Error(`bar ${i + 1} lasts ${at.toFixed(2)}, not ${bar}: "${b}"`);
  });
  return { notes: out, bars: all.length };
}

/** A pattern's steps over a section: what starts, when, and for how long. */
function steps(pattern: string, count: number, bar: number) {
  const patterns = pattern.split("|").map((p) => p.replaceAll(" ", ""));
  const out: { mark: string; at: number; length: number }[] = [];
  for (let i = 0; i < count; i++) {
    const p = patterns[i % patterns.length];
    const step = bar / p.length;
    [...p].forEach((mark, j) => {
      if (mark === "-") {
        const last = out.at(-1);
        if (last && Math.abs(last.at + last.length - (i * bar + j * step)) < 1e-6)
          last.length += step;
      } else if (mark !== ".") out.push({ mark, at: i * bar + j * step, length: step });
    });
  }
  return out;
}

export function perform(name: string, song: Song): Performance {
  const { bar, band } = song;
  const luck = chance(name);
  const warnings: string[] = [];
  const notes: Note[] = [];
  const hands = new Map<string, number[]>();
  const slow: { from: number; to: number }[] = [];

  let start = 0;
  song.form.forEach((section, n) => {
    const chords = harmony(section.chords, bar);
    const length = chords.bars * bar;
    const level = section.level ?? 1;
    if (section.slowing) {
      slow.push({ from: start + length - section.slowing * bar, to: start + length });
    }
    for (const [player, part] of Object.entries(section.parts)) {
      if (!band[player]) throw new Error(`${name}: nobody is called "${player}"`);
      const add = (at: number, long: number, note: number, strength: number, late = 0) =>
        notes.push({
          player,
          at: start + at,
          length: long,
          note: note + 12 * (band[player].octave ?? 0),
          strength: strength * level,
          late,
        });
      const warn = (what: string) => warnings.push(`${name} §${n + 1} ${player}: ${what}`);
      play(part, player, chords, add, warn);
    }
    start += length;
  });

  type Add = (at: number, long: number, note: number, strength: number, late?: number) => void;

  function play(
    part: Part,
    player: string,
    chords: Harmony,
    add: Add,
    warn: (what: string) => void,
  ) {
    if (typeof part === "string") sing(part, chords, add, warn);
    else if (part.kind === "duet") {
      sing(part.tune, chords, add, warn);
      const second: Add = (at, long, note, strength, late) => {
        const under = along(note, part.steps, part.key);
        const now = chords.at(at);
        add(at, long, long < 0.4 ? under : agree(under, note, now), strength * 0.82, late);
      };
      sing(part.tune, chords, second, () => {});
    } else if (part.kind === "comp") accompany(part, player, chords, add);
    else if (part.kind === "bass") walk(part, chords, add);
    else beat(part, chords, add);
  }

  function sing(text: string, chords: Harmony, add: Add, warn: (what: string) => void) {
    const tune = melody(text, bar);
    if (tune.bars !== chords.bars)
      throw new Error(`${tune.bars} bars of melody over ${chords.bars}: "${text}"`);
    const pcs = new Set(tune.notes.flatMap((s) => s.notes.map((x) => x % 12)));
    const mean =
      tune.notes.reduce((sum, s) => sum + s.notes[0], 0) / Math.max(1, tune.notes.length);
    for (const s of tune.notes) {
      const accent = s.marks.includes("^") ? 16 : 0;
      const pulse = s.at % bar < 0.01 ? 6 : s.at % 1 < 0.01 ? 2 : -3;
      const height = Math.max(-8, Math.min(10, (s.notes[0] - mean) * 0.9));
      // Four-bar phrases grow towards their third bar and settle.
      const phrase = 5 * Math.sin((((s.at / bar) % 4) / 4) * Math.PI);
      const strength = 80 + accent + pulse + height + phrase;
      const length = s.marks.includes("'") ? s.length * 0.45 : s.length * 0.97;
      for (const note of s.notes) {
        if (s.length >= 1 && !song.loose) {
          const rub = rubs(note, chords.at(s.at));
          if (rub) warn(`bar ${Math.floor(s.at / bar) + 1}: ${rub} over ${chords.at(s.at).name}`);
        }
        if (s.marks.includes("=")) {
          const quick = 1 / Math.max(4, Math.round((60 / song.tempo) * 13));
          for (let t = 0; t < s.length - 1e-6; t += quick)
            add(s.at + t, quick * 0.95, note, strength - 14 + (t === 0 ? 12 : 0));
          continue;
        }
        const seconds = 60 / song.tempo;
        if (s.marks.includes("`")) {
          add(s.at, 0.06 / seconds, note - 1, strength - 16);
          add(s.at, length, note, strength, 0.055);
        } else if (s.marks.includes("~")) {
          const above = pcs.has((note + 2) % 12) || !pcs.has((note + 1) % 12) ? 2 : 1;
          add(s.at, 0.07 / seconds, note, strength);
          add(s.at, 0.07 / seconds, note + above, strength - 12, 0.07);
          add(s.at, length, note, strength - 6, 0.14);
        } else add(s.at, length, note, strength);
      }
    }
  }

  function accompany(part: Comp, player: string, chords: Harmony, add: Add) {
    const range = [pitch(part.range[0]), pitch(part.range[1])] as const;
    const strum = voiceOf(band[player].plays).strum ?? 0.004;
    let current: Chord | null = null;
    let hand = hands.get(player) ?? null;
    for (const s of steps(part.steps, chords.bars, bar)) {
      const now = s.mark === "N" ? chords.next(s.at) : chords.at(s.at);
      if (now.name !== current?.name || !hand || hand.length !== part.size) {
        hand = voicing(now, part.size, range, hand);
        current = now;
      }
      const length = part.ring ? Math.max(s.length, chords.end(s.at) - s.at) : s.length * 0.92;
      const metre = s.at % bar < 0.01 ? 5 : s.at % 1 < 0.01 ? 0 : -4;
      if (s.mark === "B" || s.mark === "F") {
        const pc = s.mark === "B" ? now.bass : (now.root + (now.tones.includes(6) ? 6 : 7)) % 12;
        add(s.at, length, nearest(pc, range[0] - 7), 78 + metre);
      } else if (/[1-6]/.test(s.mark)) {
        const i = Number(s.mark) - 1;
        const note = hand[i % hand.length] + 12 * Math.floor(i / hand.length);
        add(s.at, length, note, 66 + metre);
      } else {
        const up = s.mark === "u";
        const strength = (s.mark === "X" ? 84 : up ? 56 : 68) + metre;
        const order = up ? [...hand].reverse() : hand;
        order.forEach((note, i) => add(s.at, length, note, strength - i, i * strum));
      }
    }
    if (hand) hands.set(player, hand);
  }

  function walk(part: Bass, chords: Harmony, add: Add) {
    const low = pitch(part.low);
    const inRange = (pc: number) => low + ((((pc - low) % 12) + 12) % 12);
    for (const s of steps(part.steps, chords.bars, bar)) {
      const now = chords.at(s.at);
      const after = chords.next(s.at);
      const root = inRange(now.bass);
      const tone = (semitones: readonly number[], fallback: number) =>
        semitones.find((t) => now.tones.includes(t)) ?? fallback;
      const over = (t: number) => root + ((now.root - now.bass + t + 24) % 12);
      const note = {
        R: root,
        r: root + 12,
        "3": over(tone([3, 4, 5], 7)),
        "5": over(tone([7, 6, 8], 7)),
        L: over(tone([7, 6, 8], 7)) - (over(tone([7, 6, 8], 7)) - 12 >= low - 3 ? 12 : 0),
        "6": over(now.tones.includes(3) && !now.tones.includes(9) ? 10 : 9),
        "7": over(tone([10, 11, 9], 10)),
        a: nearest(after.bass, root + 3) - 1,
        A: nearest(after.bass, root + 3) + 1,
        n: inRange(after.bass),
      }[s.mark];
      if (note === undefined) throw new Error(`${name}: no "${s.mark}" in a bass`);
      add(s.at, s.length * 0.94, note, 82 + (s.at % bar < 0.01 ? 6 : 0));
    }
  }

  function beat(part: Drums, chords: Harmony, add: Add) {
    for (const [drum, pattern] of Object.entries(part.steps)) {
      for (const s of steps(pattern, chords.bars, bar)) {
        const strength = { x: 74, X: 100, o: 42 }[s.mark];
        if (!strength) throw new Error(`${name}: no "${s.mark}" in a drum`);
        add(s.at, Math.max(0.25, s.length), DRUMS[drum as keyof typeof DRUMS], strength);
      }
    }
  }

  // From beats to seconds: swing first, then the tempo, which eases where a section slows.
  const swing = song.swing ?? 0.5;
  const unit = song.swingOf ?? 1;
  const swung = (beat: number) => {
    const whole = Math.floor(beat / unit + 1e-6);
    const p = beat / unit - whole;
    return (whole + (p < 0.5 ? p * 2 * swing : swing + (p - 0.5) * 2 * (1 - swing))) * unit;
  };
  const seconds = (beat: number) => {
    let time = swung(beat);
    for (const { from, to } of slow) {
      const into = Math.max(0, Math.min(beat, to) - from);
      time += (into * into * 0.35) / (to - from);
    }
    return 0.15 + (time * 60) / song.tempo;
  };

  const rank = { off: 0, control: 1, on: 2 };
  const players: Record<string, Event[]> = {};
  for (const player of Object.keys(band)) {
    const { kind } = voiceOf(band[player].plays);
    const events: Event[] = [];
    const loose = kind === "kit" ? 0.003 : 0.006;
    for (const note of notes) {
      if (note.player !== player) continue;
      const time = Math.max(0, seconds(note.at) + luck() * loose + (note.late ?? 0));
      const until = Math.max(time + 0.04, seconds(note.at + note.length));
      const strength = Math.round(Math.max(12, Math.min(124, note.strength + luck() * 5)));
      if (note.note < 0 || note.note > 127) throw new Error(`${name}: note ${note.note}`);
      events.push({ time, type: "on", a: note.note, b: strength });
      events.push({ time: until, type: "off", a: note.note, b: 0 });
      if (kind === "sung" || kind === "reeds") events.push(...breath(time, until, kind === "sung"));
    }
    // At the same instant, "off" goes before "on".
    events.sort((x, y) => x.time - y.time || rank[x.type] - rank[y.type]);
    players[player] = untangle(events);
  }
  return { players, seconds: seconds(start), warnings };
}

/** A held note grows and fades a little, and a singing instrument's vibrato comes in late. */
function breath(from: number, to: number, vibrato: boolean): Event[] {
  const out: Event[] = [];
  const control = (time: number, a: number, b: number) =>
    out.push({ time, type: "control", a, b: Math.round(b) });
  const long = to - from;
  control(from - 0.002, VIBRATO, 0);
  if (long < 0.45) {
    control(from - 0.002, EXPRESSION, 112);
    return out;
  }
  for (let t = 0; t < long; t += 0.05) {
    const p = t / long;
    control(from - 0.002 + t, EXPRESSION, 98 + 24 * Math.sin(Math.PI * Math.min(1, p * 1.15)));
    if (vibrato && t > 0.25) control(from + t, VIBRATO, Math.min(48, (t - 0.25) * 90));
  }
  return out;
}

/** Drops the "off" of a note that was struck again meanwhile: it would cut the new one. */
function untangle(events: Event[]): Event[] {
  const sounding = new Map<number, number>();
  const out: Event[] = [];
  for (const e of events) {
    const count = sounding.get(e.a) ?? 0;
    if (e.type === "on") {
      if (count > 0) out.push({ ...e, type: "off", b: 0 });
      sounding.set(e.a, count + 1);
      out.push(e);
    } else if (e.type === "off") {
      sounding.set(e.a, count - 1);
      if (count === 1) out.push(e);
    } else out.push(e);
  }
  return out;
}

/** A second voice's note, or the nearest one of the chord under it when it is a semitone off. */
function agree(note: number, first: number, over: Chord): number {
  const pcs = classes(over);
  const off = [1, 11].some((d) => pcs.includes((note + d) % 12));
  if (pcs.includes(note % 12) || !off) return note;
  for (let n = first - 3; n > first - 12; n--) if (pcs.includes(n % 12)) return n;
  return note;
}

const NAMES = ["c", "c#", "d", "eb", "e", "f", "f#", "g", "ab", "a", "bb", "b"];
/** The name of a long note that grates on its chord: a semitone over one of its notes. */
function rubs(note: number, over: Chord): string | null {
  const pc = note % 12;
  const pcs = classes(over);
  if (pcs.includes(pc)) return null;
  const clash = pcs.some((c) => (pc - c + 12) % 12 === 1) || (over.root - pc + 12) % 12 === 1;
  return clash ? NAMES[pc] : null;
}
