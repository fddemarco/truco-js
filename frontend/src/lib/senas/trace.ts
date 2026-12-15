/**
 * Traces (experiment, `/lab/senas`): a recording of what the face tracker saw during a
 * scripted session, labelled with what the player was asked to do, so every detector can be
 * replayed and measured on the same faces (`evaluate.ts`, `pnpm senas eval`).
 *
 * A trace keeps, per frame: the blendshapes, the 478 landmarks (int16) and two small crops (the
 * mouth, 32x16 colour, and the nose bridge, 24x24 grey). No full frames: no one can watch the
 * video back, but new crop features can be tried on old traces. A trace stays on the player's
 * device unless they share the file. Gzipped JSON (`.senas.json.gz`).
 *
 * Pure: no camera, no DOM (CompressionStream and atob/btoa exist in browsers and Node).
 */
import type { FaceFrame, View } from "./features.ts";
import type { Target } from "./gestures.ts";

export interface Segment {
  target: Target;
  rep: number;
  /** Milliseconds on the trace's clock. */
  from: number;
  to: number;
}

export interface Trace {
  version: 1;
  recordedAt: string;
  /** Free text: who, light, glasses, camera... */
  note?: string;
  view: View;
  /** Whether the tracker's sides were swapped (the lab's toggle) when recorded. */
  mirror: boolean;
  delegate?: string;
  /** Blendshape names, the order of each frame's scores. */
  blendshapes: string[];
  segments: Segment[];
  frames: FaceFrame[];
}

/** Landmarks are stored as int16: x, y and z times this. */
const LM_SCALE = 20000;

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

interface StoredFrame {
  t: number;
  bs: number[] | null;
  lm?: string;
  mouth?: string;
  nose?: string;
}

function storeFrame(f: FaceFrame, names: string[]): StoredFrame {
  const out: StoredFrame = {
    t: Math.round(f.t),
    bs: f.bs ? names.map((n) => Math.round((f.bs![n] ?? 0) * 1000) / 1000) : null,
  };
  if (f.lm) {
    const q = new Int16Array(f.lm.length);
    for (let i = 0; i < f.lm.length; i++)
      q[i] = Math.max(-32768, Math.min(32767, Math.round(f.lm[i] * LM_SCALE)));
    out.lm = toBase64(new Uint8Array(q.buffer));
  }
  if (f.mouth) out.mouth = toBase64(f.mouth);
  if (f.nose) out.nose = toBase64(f.nose);
  return out;
}

function loadFrame(s: StoredFrame, names: string[]): FaceFrame {
  const f: FaceFrame = {
    t: s.t,
    bs: s.bs ? Object.fromEntries(names.map((n, i) => [n, s.bs![i]])) : null,
  };
  if (s.lm) {
    const bytes = fromBase64(s.lm);
    const q = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
    f.lm = Float32Array.from(q, (v) => v / LM_SCALE);
  }
  if (s.mouth) f.mouth = fromBase64(s.mouth);
  if (s.nose) f.nose = fromBase64(s.nose);
  return f;
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** A trace as gzipped JSON. */
export async function encodeTrace(trace: Trace): Promise<Uint8Array> {
  const stored = { ...trace, frames: trace.frames.map((f) => storeFrame(f, trace.blendshapes)) };
  const json = new TextEncoder().encode(JSON.stringify(stored));
  return pipe(json, new CompressionStream("gzip"));
}

/** A trace from gzipped or plain JSON. */
export async function decodeTrace(bytes: Uint8Array): Promise<Trace> {
  const gz = bytes[0] === 0x1f && bytes[1] === 0x8b;
  const raw = gz ? await pipe(bytes, new DecompressionStream("gzip")) : bytes;
  const stored = JSON.parse(new TextDecoder().decode(raw));
  if (stored.version !== 1) throw new Error(`unknown trace version ${stored.version}`);
  return {
    ...stored,
    frames: stored.frames.map((f: StoredFrame) => loadFrame(f, stored.blendshapes)),
  };
}

/** Frames this long after a prompt changes are the player catching up: left out of labels. */
export const SETTLE_MS = 700;
/** And this long before the next prompt (the player may move early). */
export const TAIL_MS = 200;

/** What the player was asked to do at `t`, or null in a transition or outside the script. */
export function labelAt(trace: Pick<Trace, "segments">, t: number): Segment | null {
  for (const s of trace.segments) if (t >= s.from + SETTLE_MS && t < s.to - TAIL_MS) return s;
  return null;
}
