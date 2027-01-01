/**
 * An escoba game in this browser: the table kit's session (`$lib/table`) plus escoba's one
 * move, playing a card, and its beats (each step of the server, a play or a deal, one at a
 * time, with the bots taking a moment to think).
 */
import { paceOf } from "$lib/animation";
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { profile } from "$lib/profile.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import { SeatBots } from "$lib/table/seatBots";
import type { Flights } from "$lib/table/flights";
import { timesOf } from "$lib/times.svelte";
import { flightsOf } from "./flights";
import TIMES from "./times";
import type { Card, EscobaEvent, EscobaStepView, EscobaView } from "./types";

export interface EscobaBeat extends Beat<EscobaView> {
  events: EscobaEvent[];
}

/** The kind of the beat that shows how a hand ended. */
export const READING = "cuenta";

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: EscobaStepView, me: number | null): EscobaBeat {
  const at = timesOf("escoba", TIMES, paceOf(profile.timing));
  const kinds = step.events.map((e) => e.kind);
  const think = step.seat !== null && step.seat !== me ? at.think : 0;
  let ms = kinds.includes("jugar") ? at.play : at.deal;
  if (kinds.includes("escoba")) ms += at.escoba;
  if (kinds.includes("fin_mano")) ms += at.count;
  const kind = kinds.find((k) => k !== "reparto") ?? kinds[0] ?? "reparto";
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

/** After a hand, its count stays to be read, however soon the next deal comes. */
export function beatsOf(step: EscobaStepView, me: number | null): EscobaBeat[] {
  const beat = stepBeat(step, me);
  if (step.view.finished || !step.events.some((e) => e.kind === "fin_mano")) return [beat];
  const ms = timesOf("escoba", TIMES, paceOf(profile.timing)).read;
  return [beat, { ...beat, id: nextId++, seat: null, kind: READING, ms, think: 0, events: [] }];
}

export class EscobaSession extends TableSession<EscobaView, EscobaBeat> {
  // The bots this browser plays at the table (it created the game with some): loaded with
  // their engine only when one has the turn.
  private readonly seatBots = SeatBots.hosted<EscobaView>(this.gameId, () =>
    import("./bots/table").then((m) => m.playEscoba),
  );

  protected override arrived(next: EscobaView): void {
    void this.seatBots?.drive(next).then((moved) => {
      if (moved) void this.refresh();
    });
  }

  /** The cards in the air. */
  flights = $state.raw<Flights | null>(null);

  protected beatsFor(next: EscobaView, latest: EscobaView | null, lastStep: number): EscobaBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).flatMap((s) => beatsOf(s, next.me ?? null));
  }

  protected land(b: EscobaBeat): void {
    const held = this.view?.my_cards ?? [];
    super.land(b);
    this.flights = flightsOf(b, held);
    const has = (kind: string) => b.events.some((e) => e.kind === kind);
    if (has("escoba")) sound("sweep");
    else if (b.events.some((e) => e.kind === "jugar" && e.cards?.length)) sound("capture");
    else if (has("jugar")) sound("card");
    else if (has("reparto")) sound("shuffle");
  }

  /** Play `card` from this seat's hand, lifting `take` from the table (empty: drop it). */
  async play(card: Card, take: Card[]): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/escoba/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: {
          card: card as EscobaCardBody,
          take: take as EscobaCardBody[],
          since: this.since(),
        },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}

type EscobaCardBody = { number: number; suit: "espada" | "basto" | "oro" | "copa" };
