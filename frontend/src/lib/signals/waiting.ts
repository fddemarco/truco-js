/**
 * The signals made as moves (`signals_seen`): a bot's, and anyone's in strict mode. Who notices one
 * is settled by chance when it is made (the engine), but nobody could follow it at that moment:
 * a bot signs and plays in the same second. So each waits here until the viewer turns to who
 * made it, and is made then, on their face, for `BOT_SIGNAL_MS`. The table doesn't wait: a signal
 * whose card is already played has nothing left to say and is dropped.
 *
 * Pure: no DOM, no clock of its own.
 */
import type { GameView, SignalSeenView } from "$lib/api/client";
import type { Signal } from "$lib/avatar/avatar";

/** How long a waiting signal is on the face once looked at. */
export const BOT_SIGNAL_MS = 300;
/** The face at rest between two of them, so they read as two. */
export const BOT_SIGNAL_GAP_MS = 300;

/** Whether a signal means this card (Annex C.2); good envido means none. */
export function signalShows(signal: Signal, card: { number: number; suit: string }): boolean {
  const { number, suit } = card;
  switch (signal) {
    case "signal_01":
      return number === 1 && suit === "sword";
    case "signal_02":
      return number === 1 && suit === "club";
    case "signal_03":
      return number === 7 && suit === "sword";
    case "signal_04":
      return number === 7 && suit === "coin";
    case "signal_05":
      return number === 3;
    case "signal_06":
      return number === 2;
    case "signal_07":
      return number === 1 && (suit === "cup" || suit === "coin");
    default:
      return false;
  }
}

type Table = Pick<
  GameView,
  "me" | "hand_number" | "duel" | "signals_seen" | "rounds" | "results" | "envido" | "ended"
>;

/** Whether a signal no longer says anything: its card is on the table, or its envido is over. */
export function signalStale(view: Table, s: SignalSeenView): boolean {
  if (view.ended) return true;
  if (s.signal === "signal_12") return view.results.length > 0 || view.envido !== null;
  return view.rounds.some((r) => r.some((p) => p.seat === s.seat && signalShows(s.signal, p.card)));
}

export interface Waiting {
  /** The signal each seat is making now. */
  showing: Map<number, Signal>;
  /** When a signal being made ends, the first to; null when there is none. */
  until: number | null;
}

export class WaitingSignals {
  private hand = -1;
  /** When each signal was first looked at: by viewer and duel, whose lists are their own. */
  private at = new Map<string, number>();

  /** `looking`: whether the viewer's eyes are on that seat. */
  next(
    view: Table,
    looking: (seat: number) => boolean,
    now: number,
    showMs = BOT_SIGNAL_MS,
  ): Waiting {
    if (view.hand_number !== this.hand) {
      this.hand = view.hand_number;
      this.at.clear();
    }
    const out: Waiting = { showing: new Map(), until: null };
    const free = new Map<number, number>(); // when each face can make its next signal
    view.signals_seen.forEach((s, i) => {
      const key = `${view.me}:${view.duel?.join("-") ?? ""}:${i}`;
      let at = this.at.get(key);
      if (at === undefined) {
        if (signalStale(view, s)) return;
        if (!looking(s.seat)) return; // it waits
        if (now < (free.get(s.seat) ?? 0)) {
          // Its turn comes right after the one before it.
          free.set(s.seat, Infinity);
          return;
        }
        at = now;
        this.at.set(key, at);
      }
      if (now < at + showMs) {
        out.showing.set(s.seat, s.signal as Signal);
        out.until = Math.min(out.until ?? Infinity, at + showMs);
      }
      free.set(s.seat, Math.max(free.get(s.seat) ?? 0, at + showMs + BOT_SIGNAL_GAP_MS));
    });
    return out;
  }
}
