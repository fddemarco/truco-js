import { playFile } from "$lib/audio.svelte";
import { pick, REST_MS, type Level, type Word } from "./words";

export interface Cheer {
  level: Level;
  word: Word;
  /** Changes with each one, so the same word can come twice. */
  key: number;
}

/** The word over the table, if any. */
class Cheers {
  shown = $state.raw<Cheer | null>(null);
  private last: { level: Level; at: number } | null = null;
  private keys = 0;

  /** A play earned a level: any of its words. Not too often: see REST_MS. */
  shout(level: Level, now = Date.now()): void {
    const { last } = this;
    if (last && level <= last.level && now - last.at < REST_MS) return;
    this.last = { level, at: now };
    const word = pick(level);
    this.shown = { level, word, key: ++this.keys };
    playFile(`/audio/cheers/${word.toLowerCase()}.ogg`); // said in English in every language
  }

  /** The word is over. */
  done(key: number): void {
    if (this.shown?.key === key) this.shown = null;
  }

  /** The table closed. */
  clear(): void {
    this.shown = null;
    this.last = null;
  }
}

export const cheers = new Cheers();
