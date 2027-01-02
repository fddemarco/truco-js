/**
 * A match of checkers in this browser: the table kit's session (`$lib/table`) plus its two moves
 * (move a piece, huff one) and its beats: a piece goes jump by jump, and what it took leaves
 * the board once it has finished (D4.4).
 */
import { paceOf } from "$lib/animation";
import { api } from "$lib/api/client";
import { profile } from "$lib/profile.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { timesOf } from "$lib/times.svelte";
import { movingAt, type Moving } from "./moves";
import { huffSound, crowned, put, took } from "./sounds";
import TIMES from "./times";
import type { CheckersEvent, CheckersStepView, CheckersView } from "./types";

export interface CheckersBeat extends Beat<CheckersView> {
  events: CheckersEvent[];
}

const paced = (ms: number) => ms * paceOf(profile.timing);
/** How long a piece takes from cell to cell. */
export const legMs = () => paced(timesOf("checkers", TIMES).leg);

let nextId = 1;

/** One beat per step. */
export function stepBeat(step: CheckersStepView, me: number | null, shared = false): CheckersBeat {
  const at = timesOf("checkers", TIMES);
  const events = step.events;
  const kind = events[0]?.kind ?? "deal";
  const path = events.find((e) => e.kind === "play")?.path;
  // Two people at one device move in front of each other: nobody has to be waited for.
  const think = path && step.seat !== me && !shared ? paced(at.think) : 0;
  let ms = kind === "deal" ? at.start : kind === "huff" ? at.huff : at.look;
  if (path) ms += at.leg * (path.length - 1);
  if (events.some((e) => e.kind === "result")) ms += at.end;
  return {
    id: nextId++,
    seat: step.seat ?? null,
    kind,
    ms: think + paced(ms),
    think,
    view: step.view,
    events,
  };
}

export class CheckersSession extends TableSession<CheckersView, CheckersBeat> {
  /** The piece on its way across the board, over the table as it was before. */
  moving = $state.raw<Moving | null>(null);
  /** How many jumps of the move just sent the player already saw as they chose it. */
  private made = 0;

  protected beatsFor(next: CheckersView, latest: CheckersView | null, lastStep: number) {
    // Arriving mid-game: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps
      .filter((s) => s.index > lastStep)
      .map((s) => stepBeat(s, next.me ?? null, this.local));
  }

  protected override land(b: CheckersBeat): void {
    const e = b.events.find((x) => x.kind === "play");
    const move = e?.path ? { path: e.path, taken: e.taken ?? [] } : null;
    const [made, legs] = [this.made, (move?.path.length ?? 1) - 1];
    this.made = 0;
    this.thinking = false;
    const at = (jumps: number, run: () => void) => {
      if (jumps <= 0) run();
      else setTimeout(() => this.beat?.id === b.id && run(), jumps * legMs());
    };
    for (let leg = Math.max(made, 1); move && leg <= legs; leg++)
      at(leg - made - 1, () => {
        this.moving = movingAt(move, leg);
        if (move.taken.length) took();
        else put();
      });
    // Taken pieces leave, and a king is crowned, once the piece has got there.
    at(move && (move.taken.length || e?.crowned) ? legs - made : 0, () => {
      this.moving = null;
      super.land(b);
      if (e?.crowned) crowned();
      if (b.kind === "huff") huffSound();
    });
  }

  /** The board has no secrets: two people at one device need no curtain, only the next one's
   * own view, which has their moves. */
  protected override settle(next: CheckersView): void {
    const { seat } = this;
    this.moving = null;
    super.settle(next);
    this.revealed = true;
    if (seat !== null && this.seat !== seat) void this.refresh();
  }

  /** Move a piece along `path`, whose first `made` jumps are on screen already. */
  play(path: readonly number[], made: number): Promise<void> {
    this.made = made;
    return this.move({ kind: "play", path: [...path] });
  }

  /** Huff the rival's piece at `cell`, which didn't take. */
  huff(cell: number): Promise<void> {
    return this.move({ kind: "huff", path: [], cell });
  }

  private async move(body: { kind: "play" | "huff"; path: number[]; cell?: number }) {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/checkers/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
    if (this.error) this.made = 0;
  }
}
