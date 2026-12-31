/**
 * A rival's face at the table of a partido of the story: the seña that slips as a mano starts
 * (`tells.ts`), and Roca making the player's own ones back. The rival's bot waits for the first
 * (`holds`), so it is seen before any card is played.
 */
import type { GameView } from "$lib/api/client";
import type { Sena } from "$lib/avatar/avatar";
import { mix, Rng } from "$lib/bots/sim/rng";
import { log } from "$lib/log";
import { rollTell, slip } from "./tells";
import type { Rival, TellChances } from "./tiers";

/** The rival's seat: the player's is 0 (`partido.ts`). */
export const RIVAL_SEAT = 1;
/** Once the cards are dealt, before the seña. */
export const TELL_AFTER_MS = 500;
/** How long it is on their face. */
export const TELL_MS = 700;
/** Their face at rest again before they play. */
export const TELL_REST_MS = 250;
/** What Roca takes to make the player's seña back. */
export const MIRROR_AFTER_MS = 450;

const seedOf = (text: string) => mix(...Array.from(text, (c) => c.charCodeAt(0)));

interface Table {
  id: string;
  chances: TellChances;
  mirrors: Rival["mirrors"];
  /** The cards the rival was dealt, in the sim's. */
  hand: () => Promise<readonly number[] | null>;
  /** The rival no longer waits. */
  release: () => void;
}

export class Tells {
  /** What the rival's face shows now. */
  sena = $state<Sena | null>(null);
  /** The seña about to slip, once the table shows its mano. */
  due = $state.raw<{ mano: number; sena: Sena } | null>(null);
  /** The last mano looked at. */
  private mano = 0;
  private holding = false;
  /** The player's seña to make back, once their own is over. */
  private copied: { sena: Sena; ms: number } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private table: Table) {}

  /** Whether the rival waits before moving: something is about to slip. */
  holds({ hand_number, phase, seats }: GameView): boolean {
    if (phase && hand_number !== this.mano) {
      this.mano = hand_number;
      if (!seats[RIVAL_SEAT].played.length) this.roll(hand_number);
    }
    return this.holding;
  }

  /** The same mano always rolls the same, so opening the table again changes nothing. */
  private roll(mano: number): void {
    const rng = new Rng(mix(seedOf(this.table.id), mano));
    const kind = rollTell(this.table.chances, rng);
    if (!kind) return;
    this.holding = true;
    this.table
      .hand()
      .catch(() => null)
      .then((hand) => {
        const sena = hand?.length === 3 ? slip(kind, hand, rng) : null;
        if (!sena) return this.letGo();
        log.info("story.tell", { game_id: this.table.id, mano, sena, kind });
        this.due = { mano, sena };
      });
  }

  /** The table shows the mano: let it slip. */
  show(minMs: number): void {
    const { due } = this;
    if (!due) return;
    this.due = null;
    this.make(due.sena, TELL_AFTER_MS, Math.max(TELL_MS, minMs), () => {
      this.timer = setTimeout(() => this.letGo(), TELL_REST_MS);
    });
  }

  /** The player made a seña: whoever mirrors makes it back. */
  copy(sena: Sena, ms: number): void {
    if (!this.table.mirrors) return;
    if (this.holding) this.copied = { sena, ms };
    else this.make(sena, MIRROR_AFTER_MS, ms);
  }

  stop(): void {
    clearTimeout(this.timer);
  }

  private make(sena: Sena, after: number, ms: number, then?: () => void): void {
    clearTimeout(this.timer);
    this.sena = null;
    this.timer = setTimeout(() => {
      this.sena = sena;
      this.timer = setTimeout(() => {
        this.sena = null;
        then?.();
      }, ms);
    }, after);
  }

  private letGo(): void {
    this.holding = false;
    this.table.release();
    const { copied } = this;
    this.copied = null;
    if (copied) this.copy(copied.sena, copied.ms);
  }
}
