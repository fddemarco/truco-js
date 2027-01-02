/**
 * A steal the house game in this browser: the table kit's session (`$lib/table`) plus its one
 * move, playing a card, and its beats (each step of the server, a play or a deal, one at a
 * time, with the others taking a moment to think).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import type { Suit } from "$lib/cards";
import { timesOf } from "$lib/times.svelte";
import TIMES from "./times";
import type { HouseEvent, HouseMove, HouseStepView, HouseView } from "./types";

export interface HouseBeat extends Beat<HouseView> {
  events: HouseEvent[];
}

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: HouseStepView, me: number | null): HouseBeat {
  const at = timesOf("house", TIMES);
  const kind = step.events[0]?.kind ?? "deal";
  const think = step.seat !== null && step.seat !== me ? at.think : 0;
  let ms = kind === "steal" ? at.steal : kind === "deal" ? at.deal : at.play;
  if (step.events.some((e) => e.kind === "hand_end")) ms = at.steal;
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

export class HouseSession extends TableSession<HouseView, HouseBeat> {
  protected override beatsFor(
    next: HouseView,
    latest: HouseView | null,
    lastStep: number,
  ): HouseBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: HouseBeat): void {
    super.land(b);
    sound(b.kind === "deal" ? "shuffle" : "card");
  }

  /** Play a card of this seat's hand: one of the view's `moves`. */
  async play({ kind, card, target }: HouseMove): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/house/{game_id}/play", {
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
