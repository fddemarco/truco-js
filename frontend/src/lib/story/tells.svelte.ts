/**
 * A rival's face, one against one or in a duelo of a pica-pica: the seña that slips as it starts
 * (`tells.ts`), and Roca making the player's own ones back. The rival's bot waits for the first
 * (`holds`), so it is seen before any card is played.
 */
import type { GameView } from "$lib/api/client";
import type { Sena } from "$lib/avatar/avatar";
import { mix, Rng } from "$lib/bots/sim/rng";
import { log } from "$lib/log";
import { rollTell, slip } from "./tells";
import type { Rival, TellChances } from "./tiers";

/** Which mano, or which of its duelos, a view is at. */
export const momentOf = ({ hand_number, duel }: Pick<GameView, "hand_number" | "duel">): string =>
  [hand_number, ...(duel ?? [])].join("-");

/** Who a person plays against alone, when a bot of this browser does: one against one, or in a
 * duelo. Null for bots against each other, and with partners, where the señas are for them. */
export function botFaced(
  { seats, duel }: Pick<GameView, "seats" | "duel">,
  isBot: (seat: number) => boolean,
): number | null {
  const pair = duel ?? (seats.length === 2 ? [0, 1] : []);
  const bots = pair.filter(isBot);
  return bots.length === 1 ? bots[0] : null;
}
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
  /** Who plays against the player now, and what their face gives away. */
  rival: (view: GameView) => { seat: number; chances: TellChances } | null;
  mirrors?: Rival["mirrors"];
  /** The cards a rival was dealt, in the sim's. */
  hand: (seat: number) => Promise<readonly number[] | null>;
  /** The rival no longer waits. */
  release: () => void;
}

export class Tells {
  /** What the rival's face shows now. */
  sena = $state<Sena | null>(null);
  /** Whose face it is. */
  seat = $state<number | null>(null);
  /** The seña about to slip, once the table shows its mano or duelo (`momentOf`). */
  due = $state.raw<{ at: string; sena: Sena } | null>(null);
  /** The last one looked at. */
  private at = "";
  private holding = false;
  /** The player's seña to make back, once their own is over. */
  private copied: { sena: Sena; ms: number } | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private table: Table) {}

  /** Whether the rival waits before moving: something is about to slip. */
  holds(view: GameView): boolean {
    const at = momentOf(view);
    if (view.phase && at !== this.at) {
      this.at = at;
      // The one before may have ended with its seña still to come: nobody waits for it.
      if (this.holding) this.make(null);
      [this.holding, this.due, this.copied] = [false, null, null];
      const rival = this.table.rival(view);
      this.seat = rival?.seat ?? null;
      if (rival && !view.seats[rival.seat].played.length)
        this.roll(at, view, rival.seat, rival.chances);
    }
    return this.holding;
  }

  /** The same mano always rolls the same, so opening the table again changes nothing. */
  private roll(at: string, view: GameView, seat: number, chances: TellChances): void {
    const mano = view.hand_number;
    const rng = new Rng(mix(seedOf(this.table.id), mano, ...(view.duel ? [seat] : [])));
    const kind = rollTell(chances, rng);
    if (!kind) return;
    this.holding = true;
    this.table
      .hand(seat)
      .catch(() => null)
      .then((hand) => {
        if (at !== this.at) return;
        const sena = hand?.length === 3 ? slip(kind, hand, rng) : null;
        if (!sena) return this.letGo();
        log.info("bots.tell", { game_id: this.table.id, mano, seat, sena, kind });
        this.due = { at, sena };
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

  private make(sena: Sena | null, after = 0, ms = 0, then?: () => void): void {
    clearTimeout(this.timer);
    this.sena = null;
    if (!sena) return;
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
