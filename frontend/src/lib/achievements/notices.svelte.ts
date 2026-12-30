/** The achievements just won, waiting for their turn at the top of the window (Unlocked.svelte). */
import type { Achievement, Level } from "./levels";

export interface Unlocked {
  game: string;
  achievement: Achievement;
  /** The best of the levels it reached at once. */
  level: Level;
}

class Queue {
  waiting = $state.raw<Unlocked[]>([]);
  /** Something else has the whole window: they come after it. */
  held = $state(false);

  add(won: readonly Unlocked[]): void {
    this.waiting = [...this.waiting, ...won];
  }
  /** The first has been seen. */
  next(): void {
    this.waiting = this.waiting.slice(1);
  }
  clear(): void {
    this.waiting = [];
  }
}

export const unlocked = new Queue();
