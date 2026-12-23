/**
 * The 3D tables' sounds, made in code: a short burst of filtered noise. A low `pitch` is wood
 * or felt, a high one bone or tin. It follows the profile's effects volume, like `play`.
 */
import { profile } from "$lib/profile.svelte";

export interface Knock {
  /** Seconds from now. */
  delay?: number;
  volume?: number;
  pitch?: number;
  length?: number;
  /** Stays loud to its end (a hiss, a pour) instead of dying away at once. */
  even?: boolean;
}

let audio: AudioContext | null = null;

/** The sound card at the profile's volume, or null when there is nothing to hear. */
function speaker(volume: number): { audio: AudioContext; level: number } | null {
  const level = profile.muted ? 0 : volume * profile.sfxVolume;
  if (!level || typeof AudioContext === "undefined") return null;
  audio ??= new AudioContext();
  // Browsers start sound only after a tap; a table is always opened with one.
  if (audio.state === "suspended") void audio.resume();
  return { audio, level };
}

export function knock(sound: Knock): void {
  const { delay = 0, volume = 0.3, pitch = 2200, length = 0.05, even = false } = sound;
  const out = speaker(volume);
  if (!out) return;
  const { audio, level } = out;
  const size = Math.ceil(audio.sampleRate * length);
  const buffer = audio.createBuffer(1, size, audio.sampleRate);
  const data = buffer.getChannelData(0);
  const fade = (left: number) => (even ? Math.min(1, left * 5, (1 - left) * 20) : left ** 4);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * fade(1 - i / size);
  const source = new AudioBufferSourceNode(audio, { buffer });
  source
    .connect(new BiquadFilterNode(audio, { type: "bandpass", frequency: pitch, Q: 1.4 }))
    .connect(new GainNode(audio, { gain: level }))
    .connect(audio.destination);
  source.start(audio.currentTime + delay);
}

/** A few notes going up: something went well. */
export const chime = (pitches: readonly number[], step = 0.1): void =>
  pitches.forEach((pitch, i) => knock({ delay: i * step, pitch, volume: 0.45, length: 0.18 }));

/** Eating something crisp: three bites, each a handful of cracks, the last ones duller. */
export function crunch(delay = 0): void {
  for (const [bite, at] of [0, 0.24, 0.45].entries()) {
    const soft = 1 - bite * 0.25;
    knock({ delay: delay + at, pitch: 420, volume: 0.5 * soft, length: 0.09 });
    for (let i = 0; i < 7 - bite; i++)
      knock({
        delay: delay + at + Math.random() * 0.1,
        pitch: (1400 + Math.random() * 2600) * soft,
        volume: (0.25 + Math.random() * 0.3) * soft,
        length: 0.02 + Math.random() * 0.03,
      });
  }
}

/** A swallow: a low note that jumps up and drops. */
export function gulp(delay = 0): void {
  const out = speaker(0.35);
  if (!out) return;
  const { audio, level } = out;
  const from = audio.currentTime + delay;
  const note = new OscillatorNode(audio, { type: "sine", frequency: 170 });
  note.frequency.setValueAtTime(170, from);
  note.frequency.exponentialRampToValueAtTime(430, from + 0.06);
  note.frequency.exponentialRampToValueAtTime(130, from + 0.17);
  const gain = new GainNode(audio, { gain: 0 });
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(level, from + 0.03);
  gain.gain.linearRampToValueAtTime(0, from + 0.18);
  note.connect(gain).connect(audio.destination);
  note.start(from);
  note.stop(from + 0.2);
}
