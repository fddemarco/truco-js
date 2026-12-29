/**
 * Beats: each move takes one beat on screen, so a burst of bot moves reads like a real table.
 * A game turns the server's steps into beats (truco: `$lib/animation`); the session plays them
 * one at a time with this queue, and the game's table draws the current one.
 */
import type { TableView } from "./types";

export interface Beat<V extends TableView = TableView> {
  /** Unique within a page, to restart CSS animations. */
  id: number;
  seat: number | null;
  kind: string;
  /** Total time on screen. */
  ms: number;
  /** The first part of it, before the move shows: the player thinking. */
  think: number;
  /** The table once the move is made, as the server saw it. */
  view: V;
}

/**
 * Whether `next` should replace `latest`. Responses can arrive out of order (a poll sent before
 * an action can answer after it), and an older view must never replace a newer one: its events
 * would not line up and every recent move would replay.
 */
export function isNewer(latest: TableView | null, next: TableView): boolean {
  if (latest === null || next.id !== latest.id || next.me !== latest.me) return true;
  return next.version > latest.version;
}

/**
 * Plays beats one at a time. `onBeat(beat)` fires as each one starts, and stops the queue if it
 * returns false (the beats left are dropped); `onIdle()` once the queue is empty again.
 */
export class BeatQueue<B extends { ms: number }> {
  private queue: B[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private onBeat: (beat: B) => unknown;
  private onIdle: () => void;

  constructor(onBeat: (beat: B) => unknown, onIdle: () => void) {
    this.onBeat = onBeat;
    this.onIdle = onIdle;
  }

  get busy(): boolean {
    return this.timer !== null;
  }

  push(more: B[]): void {
    this.queue.push(...more);
    if (!this.busy) this.next();
  }

  private next(): void {
    const beat = this.queue.shift();
    if (!beat) {
      this.timer = null;
      this.onIdle();
      return;
    }
    if (this.onBeat(beat) === false) {
      this.stop();
      return;
    }
    this.timer = setTimeout(() => this.next(), beat.ms);
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.queue = [];
  }
}
