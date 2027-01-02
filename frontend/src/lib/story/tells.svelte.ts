/**
 * A rival's face, one against one or in a duel of a pica-pica: the signal that slips as it starts
 * (`tells.ts`), and Rock making the player's own ones back. They have a clock of their own: the
 * rival's bot plays as always, and a card played or a new hand doesn't cut one short.
 */
import type { GameView } from "$lib/api/client";
import type { Signal } from "$lib/avatar/avatar";
import { mix, Rng } from "$lib/bots/sim/rng";
import { log } from "$lib/log";
import { rollTell, slip } from "./tells";
import type { Rival, TellChances } from "./tiers";

/** Which hand, or which of its duels, a view is at. */
export const momentOf = ({ hand_number, duel }: Pick<GameView, "hand_number" | "duel">): string =>
  [hand_number, ...(duel ?? [])].join("-");

/** Who a person plays against alone, when a bot of this browser does: one against one, or in a
 * duel. Null for bots against each other, and with partners, where the signals are for them. */
export function botFaced(
  { seats, duel }: Pick<GameView, "seats" | "duel">,
  isBot: (seat: number) => boolean,
): number | null {
  const pair = duel ?? (seats.length === 2 ? [0, 1] : []);
  const bots = pair.filter(isBot);
  return bots.length === 1 ? bots[0] : null;
}
/** Once the cards are dealt, before the signal. */
export const TELL_AFTER_MS = 500;
/** Their face at rest between two signals, so they read as two. */
export const TELL_REST_MS = 250;
/** What Rock takes to make the player's signal back. */
export const MIRROR_AFTER_MS = 450;
/** The signals that can wait for their turn on the face. */
export const TELLS_MAX = 3;

const seedOf = (text: string) => mix(...Array.from(text, (c) => c.charCodeAt(0)));

interface Table {
  id: string;
  /** Who plays against the player now, and what their face gives away. */
  rival: (view: GameView) => { seat: number; chances: TellChances } | null;
  mirrors?: Rival["mirrors"];
  /** The cards a rival was dealt, in the sim's. */
  hand: (seat: number) => Promise<readonly number[] | null>;
}

interface Made {
  seat: number;
  signal: Signal;
  /** How long it waits, and how long it lasts. */
  after: number;
  ms: number;
}

export class Tells {
  /** What a rival's face shows now. */
  face = $state.raw<{ seat: number; signal: Signal } | null>(null);
  /** The signals about to slip, each once the table shows its hand or duel (`momentOf`). */
  due = $state.raw<readonly (Omit<Made, "after"> & { at: string })[]>([]);
  /** The hand or duel looked at last, and who the player faces in it. */
  private at = "";
  private seat: number | null = null;
  /** Made one after another, whatever happens at the table meanwhile. */
  private queue: Made[] = [];
  private making = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor(private table: Table) {}

  /** The table has news: a new hand or duel can have its signal. Nobody waits for it. */
  watch(view: GameView): void {
    const at = momentOf(view);
    if (!view.phase || at === this.at) return;
    this.at = at;
    const rival = this.table.rival(view);
    this.seat = rival?.seat ?? null;
    if (rival && !view.seats[rival.seat].played.length)
      this.roll(at, view, rival.seat, rival.chances);
  }

  /** The same hand always rolls the same, so opening the table again changes nothing. */
  private roll(at: string, view: GameView, seat: number, chances: TellChances): void {
    const handNo = view.hand_number;
    const rng = new Rng(mix(seedOf(this.table.id), handNo, ...(view.duel ? [seat] : [])));
    const kind = rollTell(chances, rng);
    if (!kind) return;
    this.table
      .hand(seat)
      .catch(() => null)
      .then((hand) => {
        // The cards that came are of the hand that is being played now.
        if (at !== this.at || hand?.length !== 3) return;
        const signal = slip(kind, hand, rng);
        if (!signal) return;
        log.info("bots.tell", { game_id: this.table.id, handNo, seat, signal, kind });
        this.due = [...this.due, { at, seat, signal, ms: chances.ms }].slice(-TELLS_MAX);
      });
  }

  /** The table shows this hand or duel: let its signal slip. */
  show(at: string, minMs: number): void {
    const now = this.due.filter((tell) => tell.at === at);
    if (!now.length) return;
    this.due = this.due.filter((tell) => tell.at !== at);
    for (const { seat, signal, ms } of now)
      this.make({ seat, signal, after: TELL_AFTER_MS, ms: Math.max(ms, minMs) });
  }

  /** The player made a signal: whoever mirrors makes it back. */
  copy(signal: Signal, ms: number): void {
    if (this.table.mirrors && this.seat !== null)
      this.make({ seat: this.seat, signal, after: MIRROR_AFTER_MS, ms });
  }

  stop(): void {
    clearTimeout(this.timer);
    this.queue = [];
  }

  private make(made: Made): void {
    if (this.queue.length < TELLS_MAX) this.queue.push(made);
    if (!this.making) this.next();
  }

  private next(): void {
    const made = this.queue.shift();
    this.making = !!made;
    if (!made) return;
    const { seat, signal, after, ms } = made;
    this.timer = setTimeout(() => {
      this.face = { seat, signal };
      this.timer = setTimeout(() => {
        this.face = null;
        this.timer = setTimeout(() => this.next(), TELL_REST_MS);
      }, ms);
    }, after);
  }
}
