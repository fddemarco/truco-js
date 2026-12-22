/**
 * A dominó game in this browser: the table kit's session (`$lib/table`) plus dominó's two
 * moves, a tile and a draw, and its beats (each step of the server, one at a time, the others
 * taking a moment to think). The table passes for whoever can't move, so a pass is a beat too.
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import type { DominoEvent, DominoStepView, DominoView, Side, Tile } from "./types";

export interface DominoBeat extends Beat<DominoView> {
  events: DominoEvent[];
}

// The server waits these times before the next deal: keep SHOW_MS and SHOW_END_MS in the backend's
// `app/games/domino/session.py` equal.
export const THINK_MS = 600; // a bot or another player, before its tile shows
const PLAY_MS = 600;
const DRAW_MS = 450;
const PASS_MS = 900; // long enough to read who passed
const DEAL_MS = 700;
const END_MS = 1500; // the last tile, before the hand's points cover the line

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: DominoStepView, me: number | null): DominoBeat {
  const kind = step.events[0]?.kind ?? "reparto";
  // Nobody thinks before a pass: there is nothing else to do.
  const think = kind === "jugar" && step.seat !== me ? THINK_MS : 0;
  let ms = { jugar: PLAY_MS, robar: DRAW_MS, pasar: PASS_MS }[kind] ?? DEAL_MS;
  if (step.events.some((e) => e.kind === "fin_mano")) ms = END_MS;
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

export class DominoSession extends TableSession<DominoView, DominoBeat> {
  protected override beatsFor(
    next: DominoView,
    latest: DominoView | null,
    lastStep: number,
  ): DominoBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: DominoBeat): void {
    super.land(b);
    if (b.kind === "jugar" || b.kind === "robar") sound("card");
    else if (b.kind === "reparto") sound("shuffle");
  }

  /** Put a tile of this seat's hand at one end of the line. */
  play(tile: Tile, side: Side): Promise<void> {
    return this.move({ kind: "jugar", tile: { a: tile.a, b: tile.b }, side });
  }

  /** Draw a tile from the pozo. */
  draw(): Promise<void> {
    return this.move({ kind: "robar" });
  }

  private async move(
    move: { kind: "jugar"; tile: Tile; side: Side } | { kind: "robar" },
  ): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/domino/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ...move, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
