/**
 * A chinchón or conga game in this browser: the table kit's session (`$lib/table`) plus chinchón's
 * moves (draw, throw, cut) and its beats (each step of the server, a move or a deal, one at a
 * time, with the bots taking a moment to think before they draw).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import { SeatBots } from "$lib/table/seatBots";
import type { Card, ChinchonEvent, ChinchonStepView, ChinchonView } from "./types";

export interface ChinchonBeat extends Beat<ChinchonView> {
  events: ChinchonEvent[];
}

export const THINK_MS = 500; // a bot or another player, before it draws
const DRAW_MS = 450;
const THROW_MS = 650;
const CUT_MS = 1200; // a cut, and the hand laid down
const CHINCHON_MS = 1200; // more time for a chinchón
const DEAL_MS = 700;

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: ChinchonStepView, me: number | null): ChinchonBeat {
  const kinds = step.events.map((e) => e.kind);
  const other = step.seat !== null && step.seat !== undefined && step.seat !== me;
  const think = other && kinds.includes("robar") ? THINK_MS : 0;
  let ms = DEAL_MS;
  if (kinds.includes("robar")) ms = DRAW_MS;
  else if (kinds.includes("tirar")) ms = THROW_MS;
  if (kinds.includes("cortar") || kinds.includes("fin_mano")) ms = CUT_MS;
  if (kinds.includes("chinchon")) ms += CHINCHON_MS;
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

type CardBody = {
  number: number;
  suit: "espada" | "basto" | "oro" | "copa" | "comodin";
};

export class ChinchonSession extends TableSession<ChinchonView, ChinchonBeat> {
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
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected land(b: ChinchonBeat): void {
    super.land(b);
    if (b.events.some((e) => e.kind === "tirar" || e.kind === "robar")) sound("card");
    else if (b.events.some((e) => e.kind === "reparto")) sound("shuffle");
  }

  /** Take the top card of the mazo or the pozo. */
  draw(source: "mazo" | "pozo"): Promise<void> {
    return this.move({ kind: "robar", source });
  }

  /** Throw `card` to the pozo. */
  throwCard(card: Card): Promise<void> {
    return this.move({ kind: "tirar", card: card as CardBody });
  }

  /** Cut, putting `card` face down. */
  cut(card: Card): Promise<void> {
    return this.move({ kind: "cortar", card: card as CardBody });
  }

  private async move(body: {
    kind: "robar" | "tirar" | "cortar";
    source?: "mazo" | "pozo";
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
