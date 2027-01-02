/**
 * A chinchón or conga game in this browser: the table kit's session (`$lib/table`) plus chinchón's
 * moves (draw, throw, cut) and its beats (each step of the server, a move or a deal, one at a
 * time, with the bots taking a moment to think before they draw).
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
import type { Card, ChinchonEvent, ChinchonStepView, ChinchonView } from "./types";

export interface ChinchonBeat extends Beat<ChinchonView> {
  events: ChinchonEvent[];
}

/** The kind of the beat that shows how a hand ended. */
export const READING = "cuenta";

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: ChinchonStepView, me: number | null): ChinchonBeat {
  const at = timesOf(step.view.game, TIMES, paceOf(profile.timing));
  const kinds = step.events.map((e) => e.kind);
  const other = step.seat !== null && step.seat !== undefined && step.seat !== me;
  const think = other && kinds.includes("draw") ? at.think : 0;
  let ms = at.deal;
  if (kinds.includes("draw")) ms = at.draw;
  else if (kinds.includes("discard")) ms = at.throw;
  if (kinds.includes("cut") || kinds.includes("hand_end")) ms = at.cut;
  if (kinds.includes("chinchon")) ms += at.chinchon;
  const kind = kinds.find((k) => k !== "deal") ?? kinds[0] ?? "deal";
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

/** After a hand, its result stays to be read, however soon the next deal comes. */
export function beatsOf(step: ChinchonStepView, me: number | null): ChinchonBeat[] {
  const beat = stepBeat(step, me);
  if (step.view.finished || !step.events.some((e) => e.kind === "hand_end")) return [beat];
  const ms = timesOf(step.view.game, TIMES, paceOf(profile.timing)).read;
  return [beat, { ...beat, id: nextId++, seat: null, kind: READING, ms, think: 0, events: [] }];
}

type CardBody = {
  number: number;
  suit: "sword" | "club" | "coin" | "cup" | "joker";
};

export class ChinchonSession extends TableSession<ChinchonView, ChinchonBeat> {
  /** The cards in the air. */
  flights = $state.raw<Flights | null>(null);

  // The bots this browser plays at the table (it created the game with some): loaded with
  // their engine only when one has the turn.
  private readonly seatBots = SeatBots.hosted<ChinchonView>(this.gameId, () =>
    import("./bots/table").then((m) => m.playChinchon),
  );

  protected override arrived(next: ChinchonView): void {
    void this.seatBots?.drive(next).then((moved) => {
      if (moved) void this.refresh();
    });
  }

  protected beatsFor(
    next: ChinchonView,
    latest: ChinchonView | null,
    lastStep: number,
  ): ChinchonBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).flatMap((s) => beatsOf(s, next.me ?? null));
  }

  protected land(b: ChinchonBeat): void {
    super.land(b);
    this.flights = flightsOf(b);
    if (b.events.some((e) => e.kind === "cut")) sound("cut");
    else if (b.events.some((e) => e.kind === "discard" || e.kind === "draw")) sound("card");
    else if (b.events.some((e) => e.kind === "deal")) sound("shuffle");
  }

  /** Take the top card of the stock or the pile. */
  draw(source: "stock" | "pile"): Promise<void> {
    return this.move({ kind: "draw", source });
  }

  /** Throw `card` to the pile. */
  throwCard(card: Card): Promise<void> {
    return this.move({ kind: "discard", card: card as CardBody });
  }

  /** Cut, putting `card` face down. */
  cut(card: Card): Promise<void> {
    return this.move({ kind: "cut", card: card as CardBody });
  }

  private async move(body: {
    kind: "draw" | "discard" | "cut";
    source?: "stock" | "pile";
    card?: CardBody;
  }): Promise<void> {
    const token = this.token;
    if (!token) return;
    const path =
      this.view?.game === "conga" ? "/api/conga/{game_id}/play" : "/api/chinchon/{game_id}/play";
    await this.send(
      api.POST(path, {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
