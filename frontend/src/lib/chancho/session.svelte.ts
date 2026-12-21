/**
 * A chancho va game in this browser: the table kit's session (`$lib/table`) plus chancho va's
 * two moves, choosing the card to pass and putting the hand on the table, and its beats (each
 * step of the server: a deal, a pass, a hand down, the round's end).
 *
 * Everyone moves at once at this table, so beats are short. Once another hand is on the
 * table, this browser notes when it first showed it: putting ours down sends how long we took
 * since (`reaction_ms`), so polling and the network don't count against us (V6.3).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Card, ChanchoEvent, ChanchoStepView, ChanchoView } from "./types";

export interface ChanchoBeat extends Beat<ChanchoView> {
  events: ChanchoEvent[];
}

const DEAL_MS = 600;
const PASS_MS = 380;
const HAND_MS = 120; // a hand going down: at once, it's a race
const ROUND_MS = 700; // the round's end: who was last

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: ChanchoStepView): ChanchoBeat {
  const kinds = step.events.map((e) => e.kind);
  let ms = DEAL_MS;
  if (kinds.includes("pase")) ms = PASS_MS;
  if (kinds.includes("chancho") || kinds.includes("mano")) ms = HAND_MS;
  if (kinds.includes("letra") || kinds.includes("falsa")) ms = ROUND_MS;
  return {
    id: nextId++,
    seat: step.seat ?? null,
    kind: kinds.find((k) => k !== "reparto") ?? kinds[0] ?? "reparto",
    ms,
    think: 0,
    view: step.view,
    events: step.events,
  };
}

/** Whether a hand other than `me`'s is down on the table this view shows. */
export const otherHandDown = (view: ChanchoView | null) =>
  !!view?.race && view.seats.some((s) => s.planted && s.seat !== view.me);

export class ChanchoSession extends TableSession<ChanchoView, ChanchoBeat> {
  /** Everyone plays at once and a race lasts 5 s (V6.3): waiting longer to see a hand go down
   * would leave little of it. */
  protected override readonly pollMs = 1000;
  /** When this browser first showed someone else's hand on the table (performance.now()). */
  private raceSeen: number | null = null;
  private raceAt: number | null = null; // the race it belongs to (its first hand's time)

  protected beatsFor(next: ChanchoView, latest: ChanchoView | null, lastStep: number) {
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s));
  }

  protected override land(b: ChanchoBeat): void {
    super.land(b);
    this.noteRace(b.view);
    const kinds = b.events.map((e) => e.kind);
    if (kinds.includes("chancho") || kinds.includes("mano")) sound("card");
    else if (kinds.includes("pase")) sound("card");
    else if (kinds.includes("reparto")) sound("shuffle");
  }

  protected override settle(next: ChanchoView): void {
    super.settle(next);
    this.noteRace(next);
  }

  private noteRace(view: ChanchoView): void {
    const at = view.race?.at ?? null;
    if (at !== this.raceAt) {
      this.raceAt = at;
      this.raceSeen = null;
    }
    if (this.raceSeen === null && otherHandDown(view)) this.raceSeen = performance.now();
  }

  /** How long since this table showed another hand down; null before any. */
  reaction(): number | null {
    return this.raceSeen === null ? null : Math.round(performance.now() - this.raceSeen);
  }

  /** Choose the card this seat passes to the left (it can change until the pass, V4.3). */
  async pass(card: Card): Promise<void> {
    await this.move({ kind: "pasar", card: card as CardBody });
  }

  /** Put the hand on the table (V5, V6). */
  async chancho(): Promise<void> {
    await this.move({ kind: "chancho", reaction_ms: this.reaction() });
  }

  // Everyone moves at once: a card chosen just as a hand went down elsewhere, or a hand put
  // down as the round ended, reaches a table that moved on. That's the race, not an error:
  // the refusal stays quiet and the table catches up.
  private async move(body: {
    kind: "pasar" | "chancho";
    card?: CardBody;
    reaction_ms?: number | null;
  }) {
    const token = this.token;
    if (!token) return;
    const version = this.view?.version;
    await this.send(
      api.POST("/api/chancho/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
      [400],
    );
    if (this.view?.version === version) await this.refresh();
  }
}

type CardBody = { number: number; suit: "espada" | "basto" | "oro" | "copa" };
