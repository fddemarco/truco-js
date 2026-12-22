/**
 * A casita robada game in this browser: the table kit's session (`$lib/table`) plus its one
 * move, playing a card, and its beats (each step of the server, a play or a deal, one at a
 * time, with the others taking a moment to think).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import type { Suit } from "$lib/cards";
import type { CasitaEvent, CasitaMove, CasitaStepView, CasitaView } from "./types";

export interface CasitaBeat extends Beat<CasitaView> {
  events: CasitaEvent[];
}

// The server waits for these before the next deal: no beat of someone else may last longer than
// SHOW_MS in the backend's `app/games/casita/session.py`.
export const THINK_MS = 600; // a bot or another player, before its card shows
const PLAY_MS = 900;
const STEAL_MS = 1400; // a casita changes hands: time to see whose
const DEAL_MS = 700;

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: CasitaStepView, me: number | null): CasitaBeat {
  const kind = step.events[0]?.kind ?? "reparto";
  const think = step.seat !== null && step.seat !== me ? THINK_MS : 0;
  let ms = kind === "robar" ? STEAL_MS : kind === "reparto" ? DEAL_MS : PLAY_MS;
  if (step.events.some((e) => e.kind === "fin_mano")) ms = STEAL_MS;
  return {
    id: nextId++,
    seat: step.seat ?? null,
    kind,
    ms: think + ms,
    think,
    view: step.view,
    events: step.events,
  };
}

export class CasitaSession extends TableSession<CasitaView, CasitaBeat> {
  protected override beatsFor(
    next: CasitaView,
    latest: CasitaView | null,
    lastStep: number,
  ): CasitaBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: CasitaBeat): void {
    super.land(b);
    sound(b.kind === "reparto" ? "shuffle" : "card");
  }

  /** Play a card of this seat's hand: one of the view's `moves`. */
  async play({ kind, card, target }: CasitaMove): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/casita/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: {
          kind,
          card: { number: card.number, suit: card.suit as Suit },
          target,
          since: this.since(),
        },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
