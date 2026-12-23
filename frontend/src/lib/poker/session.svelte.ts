/**
 * A poker game in this browser: the table kit's session (`$lib/table`) plus poker's moves and
 * its beats (each step of the server, one at a time: a player's move, the next cards, the
 * showdown).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { PokerEvent, PokerMove, PokerStepView, PokerView } from "./types";

export interface PokerBeat extends Beat<PokerView> {
  events: PokerEvent[];
}

// The server waits these times before the next deal: keep SHOW_MS and QUICK in the backend's
// `app/games/poker/session.py` equal.
export const SHOW_MS: Record<string, number> = {
  irse: 750,
  pasar: 750,
  igualar: 950,
  apostar: 1100,
  subir: 1100,
  calle: 1100,
  mostrar: 1800,
  pozo: 1800,
};
export const QUICK = 0.5;
const DEAL_MS = 900;
/** The part of a move's time the others take to think. */
const THINK = 0.55;
const MOVES = ["irse", "pasar", "igualar", "apostar", "subir"];

let nextId = 1;

/** Whether some person is still in the hand: if not, the bots finish it faster. */
const watched = (view: PokerView) =>
  view.seats.some((s) => s.kind === "human" && s.dealt && !s.folded);

export function stepBeat(step: PokerStepView, me: number | null): PokerBeat {
  const kind = step.events[0]?.kind ?? "reparto";
  const ms = (SHOW_MS[kind] ?? DEAL_MS) * (kind in SHOW_MS && !watched(step.view) ? QUICK : 1);
  return {
    id: nextId++,
    seat: step.seat ?? null,
    kind,
    ms,
    think: MOVES.includes(kind) && step.seat !== me ? ms * THINK : 0,
    view: step.view,
    events: step.events,
  };
}

export class PokerSession extends TableSession<PokerView, PokerBeat> {
  protected override beatsFor(
    next: PokerView,
    latest: PokerView | null,
    lastStep: number,
  ): PokerBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: PokerBeat): void {
    super.land(b);
    if (b.kind === "calle" || b.kind === "mostrar") sound("card");
    else if (b.kind === "reparto") sound("shuffle");
  }

  async play(move: PokerMove): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/poker/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ...move, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
