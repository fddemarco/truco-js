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
}

let audio: AudioContext | null = null;

export function knock({ delay = 0, volume = 0.3, pitch = 2200, length = 0.05 }: Knock): void {
  const level = profile.muted ? 0 : volume * profile.sfxVolume;
  if (!level || typeof AudioContext === "undefined") return;
  audio ??= new AudioContext();
  // Browsers start sound only after a tap; a table is always opened with one.
  if (audio.state === "suspended") void audio.resume();
  const size = Math.ceil(audio.sampleRate * length);
  const buffer = audio.createBuffer(1, size, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 4;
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
