/**
 * What somebody says in the story's dialog box, one line after another. Some lines are a question:
 * the player picks once, sees the right answer and why, and goes on (`TalkBox` draws it).
 */
import type { Character } from "$lib/avatar/avatar";
import type { MessageKey } from "$lib/i18n.svelte";
import { log } from "$lib/log";

/** Its texts are the line's key with `.why`, and with `.<n>` for each option that isn't cards. */
export interface Quiz {
  /** The cards of each option (`7o 12e`), or how many written ones there are. */
  options: readonly string[] | number;
  /** Which one is right, from 0. */
  right: number;
}

export interface Line {
  /** Null for whoever tells the story. */
  who: Character | null;
  key: MessageKey;
  quiz?: Quiz;
}

export class Talk {
  /** What is being said, the line on screen first. */
  lines = $state.raw<readonly Line[]>([]);
  /** What the player picked in the question on screen: once, right or wrong. */
  picked = $state<number | null>(null);

  constructor(lines: readonly Line[] = []) {
    this.lines = lines;
  }

  /** Whether the line on screen is a question that waits for an answer. */
  get asking(): boolean {
    return !!this.lines[0]?.quiz && this.picked === null;
  }

  pick(option: number): void {
    if (!this.asking) return;
    this.picked = option;
    const { key, quiz } = this.lines[0];
    log.info("story.quiz", { key, right: option === quiz!.right });
  }

  /** The line on screen has been read. A question isn't until it is answered. */
  next(): void {
    if (this.asking) return;
    this.picked = null;
    this.lines = this.lines.slice(1);
  }
}
