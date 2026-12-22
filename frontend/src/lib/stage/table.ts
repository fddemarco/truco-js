/** A 3D table: the stage, the room on it, and what a game adds. Games extend it. */
import type { MessageKey } from "$lib/i18n.svelte";
import { Room } from "./room";
import { Stage, type Insets } from "./stage";

export interface TableOptions {
  insets: () => Insets;
  /** Says what a tapped thing of the room has to say. */
  mutter: (text: MessageKey) => void;
}

export abstract class Table3D {
  readonly stage: Stage;
  readonly room: Room;

  constructor(canvas: HTMLCanvasElement, { insets, mutter }: TableOptions) {
    this.stage = new Stage(canvas, insets);
    this.room = new Room(this.stage, mutter);
  }

  /** A tap (or a click) on the table. The game's things go first, then the room's. */
  tap(event: MouseEvent): void {
    if (!this.tapGame(event) && !this.stage.steady) this.room.tap(event);
  }

  /** True if the tap was on one of the game's things. */
  protected abstract tapGame(event: MouseEvent): boolean;

  dispose(): void {
    this.stage.dispose();
  }
}
