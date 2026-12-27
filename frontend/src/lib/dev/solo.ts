/** One sound at a time, by itself: another one takes its place. */
import { effectsVolume } from "$lib/audio.svelte";

let sound: HTMLAudioElement | null = null;

export const solo = {
  play(url: string): void {
    solo.stop();
    // Asked for by hand: it is heard even with the effects off.
    sound = Object.assign(new Audio(url), { volume: effectsVolume() || 1 });
    void sound.play().catch(() => {});
  },
  stop(): void {
    sound?.pause();
    sound = null;
  },
};
