/**
 * The guided test of the camera signals (/dev): what the player is asked to do and when, what the
 * camera measured meanwhile, and how many signals a detector gets right from it.
 *
 * A recording holds only the numbers the detectors read (`features.ts`: scores and distances
 * between 0 and 1), never an image, a crop or the face's landmarks. Nothing keeps it: it is
 * gone with the page unless the player saves it to a file. The same recording can be read by
 * any detector, so a change to one is measured on the same faces
 * (docs/adr/2026-12-27-face-measurements-stay-on-the-device.md).
 *
 * Pure: no camera, no DOM.
 */
import { SIGNALS, type Signal } from "$lib/avatar/avatar";
import { Pipeline, type DetectorKind } from "./detectors";
import type { Features } from "./features";
import { OFFICIAL } from "./gestures";

/** What is asked: rest, a signal, or talk (which should be read as nothing). */
export type Asked = Signal | "rest" | "talk";
export interface Cue {
  ask: Asked;
  /** In ms from the start. */
  from: number;
  to: number;
}

const REST_FIRST_MS = 4000;
const SIGNAL_MS = 1200;
/** Between two signals: the next one is announced meanwhile. */
const REST_MS = 1200;
const TALK_MS = 15_000;
export const REPS = 3;

/** The test's script: rest, every signal `reps` times (each round starts further on), and talk. */
export function cues(reps = REPS): Cue[] {
  const out: Cue[] = [];
  let t = 0;
  const add = (ask: Asked, ms: number) => out.push({ ask, from: t, to: (t += ms) });
  add("rest", REST_FIRST_MS);
  for (let r = 0; r < reps; r++)
    for (let i = 0; i < SIGNALS.length; i++) {
      add(SIGNALS[(i + r * 3) % SIGNALS.length], SIGNAL_MS);
      add("rest", REST_MS);
    }
  add("talk", TALK_MS);
  add("rest", 1000);
  return out;
}

export interface Recording {
  version: 1;
  cues: Cue[];
  /** The names of what is measured, and per frame its time and values (null without a face). */
  keys: string[];
  frames: { t: number; v: number[] | null }[];
}

/** Collects what the camera measures while the test runs. */
export class Recorder {
  private keys: string[] = [];
  private frames: Recording["frames"] = [];

  constructor(private script: Cue[]) {}

  push(t: number, f: Features | null) {
    if (f && !this.keys.length) this.keys = Object.keys(f).sort();
    const v = f && this.keys.map((k) => Math.round((f[k] ?? 0) * 1e4) / 1e4);
    this.frames.push({ t: Math.round(t), v });
  }

  done(): Recording {
    return { version: 1, cues: this.script, keys: this.keys, frames: this.frames };
  }
}

const isNumbers = (v: unknown): v is number[] =>
  Array.isArray(v) && v.every((n) => typeof n === "number");

/** A saved recording, or null if the text isn't one. */
export function parseRecording(text: string): Recording | null {
  let r: Partial<Recording> | null;
  try {
    r = JSON.parse(text) as Partial<Recording> | null;
  } catch {
    return null;
  }
  const asked = [...SIGNALS, "rest", "talk"] as string[];
  const ok =
    r?.version === 1 &&
    Array.isArray(r.cues) &&
    r.cues.every((c) => asked.includes(c?.ask) && isNumbers([c.from, c.to])) &&
    Array.isArray(r.keys) &&
    r.keys.every((k) => typeof k === "string") &&
    Array.isArray(r.frames) &&
    r.frames.every(
      (f) =>
        typeof f?.t === "number" &&
        (f.v === null || (isNumbers(f.v) && f.v.length === r.keys!.length)),
    );
  return ok ? (r as Recording) : null;
}

/** The signals a detector reads in a recording, and when it starts each one. */
export function replay(rec: Recording, kind: DetectorKind): { signal: Signal; from: number }[] {
  const pipe = new Pipeline(kind, { binding: OFFICIAL, view: { w: 1, h: 1 }, smooth: 0.5 });
  const read = rec.frames.map(({ t, v }) => {
    const f = v && Object.fromEntries(rec.keys.map((k, i) => [k, v[i]]));
    return pipe.pushFeatures(f, t).made;
  });
  // The last one may still be held.
  read.push(pipe.pushFeatures(null, (rec.frames.at(-1)?.t ?? 0) + 1000).made);
  return read.flatMap((m) => (m ? [{ signal: m.signal, from: m.from }] : []));
}

export interface SignalScore {
  signal: Signal;
  asked: number;
  caught: number;
  /** Asked for this one and read another: which, how many times. */
  taken: Partial<Record<Signal, number>>;
}
export interface Score {
  signals: SignalScore[];
  asked: number;
  caught: number;
  /** Signals read that nobody made: while talking, and the rest of the time. */
  falseTalking: number;
  falseOther: number;
}

/** Someone may start a bit early, seeing it announced, or late: half the pause on each side. */
const SLACK_MS = REST_MS / 2;

/** What a detector read, against what was asked. */
export function score(script: Cue[], read: readonly { signal: Signal; from: number }[]): Score {
  const left = new Set(read);
  const signals = SIGNALS.map((signal): SignalScore => ({
    signal,
    asked: 0,
    caught: 0,
    taken: {},
  }));
  for (const cue of script) {
    const row = signals.find((s) => s.signal === cue.ask);
    if (!row) continue;
    row.asked++;
    const here = [...left].filter(
      (m) => m.from >= cue.from - SLACK_MS && m.from < cue.to + SLACK_MS,
    );
    const answer = here.find((m) => m.signal === cue.ask) ?? here[0];
    if (!answer) continue;
    left.delete(answer);
    if (answer.signal === cue.ask) row.caught++;
    else row.taken[answer.signal] = (row.taken[answer.signal] ?? 0) + 1;
  }
  const talking = script.filter((c) => c.ask === "talk");
  const falseTalking = [...left].filter((m) =>
    talking.some((c) => m.from >= c.from && m.from < c.to + SLACK_MS),
  ).length;
  return {
    signals,
    asked: signals.reduce((n, s) => n + s.asked, 0),
    caught: signals.reduce((n, s) => n + s.caught, 0),
    falseTalking,
    falseOther: left.size - falseTalking,
  };
}

/** The share of frames with a face in them. */
export const faceShare = (rec: Recording): number =>
  rec.frames.length ? rec.frames.filter((f) => f.v).length / rec.frames.length : 0;
