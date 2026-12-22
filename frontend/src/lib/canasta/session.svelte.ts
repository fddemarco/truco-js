/**
 * A canasta game in this browser: the table kit's session (`$lib/table`) plus canasta's moves
 * and its beats (each step of the server, one at a time, the others taking a moment to think
 * before they take cards).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import type {
  CanastaEvent,
  CanastaPlay,
  CanastaStepView,
  CanastaView,
  Card,
  Lay,
  SuitName,
} from "./types";

export interface CanastaBeat extends Beat<CanastaView> {
  events: CanastaEvent[];
}

export const THINK_MS = 400; // a bot or another player, before it takes cards
/**
 * How long each move of the others is on screen, thinking included: the first of these that a
 * step has. The server waits these times before the next deal: keep SHOW_MS and SHOW_END_MS in
 * the backend's `app/games/canasta/session.py` equal.
 */
export const SHOW_MS: readonly (readonly [kind: string, ms: number])[] = [
  ["levantar", 1300],
  ["canasta", 1300],
  ["bajar", 800],
  ["tirar", 550],
  ["robar", 650],
  ["preguntar", 900],
  ["responder", 900],
];
export const SHOW_END_MS = 1800; // the cut, before the count covers the table
const DEAL_MS = 700;

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: CanastaStepView, me: number | null): CanastaBeat {
  const kinds = new Set(step.events.map((e) => e.kind));
  const [kind, shown] = SHOW_MS.find(([k]) => kinds.has(k)) ?? ["reparto", DEAL_MS];
  const takes = kind === "robar" || kind === "levantar";
  const think = takes && step.seat !== me ? THINK_MS : 0;
  let ms = takes && !think ? shown - THINK_MS : shown;
  if (kinds.has("fin_mano")) ms = SHOW_END_MS;
  return {
    id: nextId++,
    seat: step.seat ?? null,
    kind,
    ms,
    think,
    view: step.view,
    events: step.events,
  };
}

const body = (c: Card) => ({ number: c.number, suit: c.suit as SuitName });
const bodies = (lays: Lay[]) => lays.map((x) => ({ number: x.number, cards: x.cards.map(body) }));

export class CanastaSession extends TableSession<CanastaView, CanastaBeat> {
  protected override beatsFor(
    next: CanastaView,
    latest: CanastaView | null,
    lastStep: number,
  ): CanastaBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: CanastaBeat): void {
    super.land(b);
    if (b.kind === "reparto") sound("shuffle");
    else if (b.kind !== "preguntar" && b.kind !== "responder") sound("card");
  }

  /** Draw from the mazo. */
  draw = () => this.move({ kind: "robar" });
  /** Take the pozo: the first lay is what joins its top card. */
  take = (lays: Lay[]) => this.move({ kind: "levantar", lays: bodies(lays) });
  /** With no mazo left, end the hand instead of taking the pozo. */
  stop = () => this.move({ kind: "terminar" });
  layDown = (lays: Lay[]) => this.move({ kind: "bajar", lays: bodies(lays) });
  throwCard = (card: Card) => this.move({ kind: "tirar", card: body(card) });
  /** The whole hand goes down, as the view's `way_out` says. */
  cut = () => this.move({ kind: "cortar" });
  /** May I cut? */
  ask = () => this.move({ kind: "preguntar" });
  answer = (yes: boolean) => this.move({ kind: "responder", yes });

  private async move(move: Partial<CanastaPlay> & Pick<CanastaPlay, "kind">): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/canasta/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { lays: [], yes: false, ...move, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
