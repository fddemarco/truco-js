/**
 * The señas made as moves (`senas_seen`): a bot's, and anyone's in strict mode. Who notices one
 * is settled by chance when it is made (the engine), but nobody could follow it at that moment:
 * a bot signs and plays in the same second. So each waits here until the viewer turns to who
 * made it, and is made then, on their face, for `BOT_SENA_MS`. The table doesn't wait: a seña
 * whose card is already played has nothing left to say and is dropped.
 *
 * Pure: no DOM, no clock of its own.
 */
import type { GameView, SenaSeenView } from "$lib/api/client";
import type { Sena } from "$lib/avatar/avatar";

/** How long a waiting seña is on the face once looked at. */
export const BOT_SENA_MS = 300;
/** The face at rest between two of them, so they read as two. */
export const BOT_SENA_GAP_MS = 300;

/** Whether a seña means this card (Anexo C.2); buen envido means none. */
export function senaShows(sena: Sena, card: { number: number; suit: string }): boolean {
  const { number, suit } = card;
  switch (sena) {
    case "sena_01":
      return number === 1 && suit === "espada";
    case "sena_02":
      return number === 1 && suit === "basto";
    case "sena_03":
      return number === 7 && suit === "espada";
    case "sena_04":
      return number === 7 && suit === "oro";
    case "sena_05":
      return number === 3;
    case "sena_06":
      return number === 2;
    case "sena_07":
      return number === 1 && (suit === "copa" || suit === "oro");
    default:
      return false;
  }
}

type Table = Pick<
  GameView,
  "me" | "hand_number" | "duel" | "senas_seen" | "rounds" | "results" | "envido" | "ended"
>;

/** Whether a seña no longer says anything: its card is on the table, or its envido is over. */
export function senaStale(view: Table, s: SenaSeenView): boolean {
  if (view.ended) return true;
  if (s.sena === "sena_12") return view.results.length > 0 || view.envido !== null;
  return view.rounds.some((r) => r.some((p) => p.seat === s.seat && senaShows(s.sena, p.card)));
}

export interface Waiting {
  /** The seña each seat is making now. */
  showing: Map<number, Sena>;
  /** The seats with a seña for the viewer, who isn't looking at them. */
  waiting: Set<number>;
  /** The señas the viewer has seen this mano, in the order they were made. */
  seen: SenaSeenView[];
  /** When a seña being made ends, the first to; null when there is none. */
  until: number | null;
}

export class WaitingSenas {
  private hand = -1;
  /** When each seña was first looked at: by viewer and duelo, whose lists are their own. */
  private at = new Map<string, number>();

  /** `looking`: whether the viewer's eyes are on that seat. */
  next(
    view: Table,
    looking: (seat: number) => boolean,
    now: number,
    showMs = BOT_SENA_MS,
  ): Waiting {
    if (view.hand_number !== this.hand) {
      this.hand = view.hand_number;
      this.at.clear();
    }
    const out: Waiting = { showing: new Map(), waiting: new Set(), seen: [], until: null };
    const free = new Map<number, number>(); // when each face can make its next seña
    view.senas_seen.forEach((s, i) => {
      const key = `${view.me}:${view.duel?.join("-") ?? ""}:${i}`;
      let at = this.at.get(key);
      if (at === undefined) {
        if (senaStale(view, s)) return;
        if (!looking(s.seat)) {
          out.waiting.add(s.seat);
          return;
        }
        if (now < (free.get(s.seat) ?? 0)) {
          // Its turn comes right after the one before it.
          free.set(s.seat, Infinity);
          return;
        }
        at = now;
        this.at.set(key, at);
      }
      out.seen.push(s);
      if (now < at + showMs) {
        out.showing.set(s.seat, s.sena as Sena);
        out.until = Math.min(out.until ?? Infinity, at + showMs);
      }
      free.set(s.seat, Math.max(free.get(s.seat) ?? 0, at + showMs + BOT_SENA_GAP_MS));
    });
    return out;
  }
}
