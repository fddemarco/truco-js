/**
 * A canasta game in this browser: the table kit's session (`$lib/table`) plus canasta's moves
 * and its beats (each step of the server, one at a time, the others taking a moment to think
 * before they take cards).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import { timesOf } from "$lib/times.svelte";
import TIMES from "./times";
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

/** What a step is, when it is more than one thing: the first of these it has. */
const KINDS = ["take", "canasta", "lay", "discard", "draw", "ask", "answer"] as const;

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: CanastaStepView, me: number | null): CanastaBeat {
  const kinds = new Set(step.events.map((e) => e.kind));
  const at = timesOf("canasta", TIMES);
  const kind = KINDS.find((k) => kinds.has(k)) ?? "deal";
  const shown = kind === "deal" ? at.deal : at[kind];
  const takes = kind === "draw" || kind === "take";
  const think = takes && step.seat !== me ? at.think : 0;
  let ms = takes && !think ? Math.max(0, shown - at.think) : Math.max(shown, think);
  if (kinds.has("hand_end")) ms = at.end;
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
    if (b.kind === "deal") sound("shuffle");
    else if (b.kind !== "ask" && b.kind !== "answer") sound("card");
  }

  /** Draw from the stock. */
  draw = () => this.move({ kind: "draw" });
  /** Take the pile: the first lay is what joins its top card. */
  take = (lays: Lay[]) => this.move({ kind: "take", lays: bodies(lays) });
  /** With no stock left, end the hand instead of taking the pile. */
  stop = () => this.move({ kind: "finish" });
  layDown = (lays: Lay[]) => this.move({ kind: "lay", lays: bodies(lays) });
  throwCard = (card: Card) => this.move({ kind: "discard", card: body(card) });
  /** The whole hand goes down, as the view's `way_out` says. */
  cut = () => this.move({ kind: "cut" });
  /** May I cut? */
  ask = () => this.move({ kind: "ask" });
  answer = (yes: boolean) => this.move({ kind: "answer", yes });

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
