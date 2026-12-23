/**
 * A partida of damas in this browser: the table kit's session (`$lib/table`) plus its two moves
 * (move a piece, blow one off) and its beats: a piece goes jump by jump, and what it took leaves
 * the board once it has finished (D4.4).
 */
import { paceOf } from "$lib/animation";
import { api } from "$lib/api/client";
import { profile } from "$lib/profile.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { movingAt, type Moving } from "./moves";
import { blown, crowned, put, took } from "./sounds";
import type { DamasEvent, DamasStepView, DamasView } from "./types";

export interface DamasBeat extends Beat<DamasView> {
  events: DamasEvent[];
}

const THINK_MS = 900; // the rival, before a move
const LEG_MS = 520; // a piece from cell to cell
const LOOK_MS = 300; // the move made, before the next
const BLOW_MS = 1300; // the piece taken off for not taking
const START_MS = 1500; // who has the white pieces
const END_MS = 900;

const paced = (ms: number) => ms * paceOf(profile.timing);
/** How long a piece takes from cell to cell. */
export const legMs = () => paced(LEG_MS);

let nextId = 1;

/** One beat per step. */
export function stepBeat(step: DamasStepView, me: number | null, shared = false): DamasBeat {
  const events = step.events;
  const kind = events[0]?.kind ?? "reparto";
  const path = events.find((e) => e.kind === "jugar")?.path;
  // Two people at one device move in front of each other: nobody has to be waited for.
  const think = path && step.seat !== me && !shared ? paced(THINK_MS) : 0;
  let ms = kind === "reparto" ? START_MS : kind === "soplar" ? BLOW_MS : LOOK_MS;
  if (path) ms += LEG_MS * (path.length - 1);
  if (events.some((e) => e.kind === "resultado")) ms += END_MS;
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

export class DamasSession extends TableSession<DamasView, DamasBeat> {
  /** The piece on its way across the board, over the table as it was before. */
  moving = $state.raw<Moving | null>(null);
  /** How many jumps of the move just sent the player already saw as they chose it. */
  private made = 0;

  protected beatsFor(next: DamasView, latest: DamasView | null, lastStep: number) {
    // Arriving mid-game: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps
      .filter((s) => s.index > lastStep)
      .map((s) => stepBeat(s, next.me ?? null, this.local));
  }

  protected override land(b: DamasBeat): void {
    const e = b.events.find((x) => x.kind === "jugar");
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
    // Taken pieces leave, and a dama is crowned, once the piece has got there.
    at(move && (move.taken.length || e?.crowned) ? legs - made : 0, () => {
      this.moving = null;
      super.land(b);
      if (e?.crowned) crowned();
      if (b.kind === "soplar") blown();
    });
  }

  /** The board has no secrets: two people at one device need no curtain, only the next one's
   * own view, which has their moves. */
  protected override settle(next: DamasView): void {
    const { seat } = this;
    this.moving = null;
    super.settle(next);
    this.revealed = true;
    if (seat !== null && this.seat !== seat) void this.refresh();
  }

  /** Move a piece along `path`, whose first `made` jumps are on screen already. */
  play(path: readonly number[], made: number): Promise<void> {
    this.made = made;
    return this.move({ kind: "jugar", path: [...path] });
  }

  /** Blow off the rival's piece at `cell`, which didn't take. */
  blow(cell: number): Promise<void> {
    return this.move({ kind: "soplar", path: [], cell });
  }

  private async move(body: { kind: "jugar" | "soplar"; path: number[]; cell?: number }) {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/damas/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
    if (this.error) this.made = 0;
  }
}
