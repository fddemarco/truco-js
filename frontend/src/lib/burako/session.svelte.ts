/**
 * A burako game in this browser: the table kit's session (`$lib/table`) plus burako's moves and
 * its beats (each step of the server, one at a time, the others taking a moment to think before
 * they take tiles).
 */
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Beat } from "$lib/table/beats";
import { timesOf } from "$lib/times.svelte";
import TIMES from "./times";
import type {
  BurakoEvent,
  BurakoPlay,
  BurakoStepView,
  BurakoView,
  Lay,
  Tile,
  TileSuit,
} from "./types";

export interface BurakoBeat extends Beat<BurakoView> {
  events: BurakoEvent[];
}

/** What a step is, when it is more than one thing: the first of these it has. */
const KINDS = ["muerto", "levantar", "canasta", "bajar", "tirar", "cambiar", "robar"] as const;

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: BurakoStepView, me: number | null): BurakoBeat {
  const kinds = new Set(step.events.map((e) => e.kind));
  const at = timesOf("burako", TIMES);
  const kind = KINDS.find((k) => kinds.has(k)) ?? "reparto";
  const shown = kind === "reparto" ? at.deal : at[kind];
  const takes = kind === "robar" || kind === "levantar";
  const think = takes && step.seat !== me ? at.think : 0;
  let ms = takes && !think ? Math.max(0, shown - at.think) : Math.max(shown, think);
  if (kinds.has("fin_mano")) ms = at.end;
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

const body = (c: Tile) => ({ number: c.number, suit: c.suit as TileSuit });

export class BurakoSession extends TableSession<BurakoView, BurakoBeat> {
  protected override beatsFor(
    next: BurakoView,
    latest: BurakoView | null,
    lastStep: number,
  ): BurakoBeat[] {
    // Arriving mid-hand: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: BurakoBeat): void {
    super.land(b);
    sound(b.kind === "reparto" ? "shuffle" : "card");
  }

  /** Draw from the mazo. */
  draw = () => this.move({ kind: "robar" });
  /** Take the whole pozo. */
  take = () => this.move({ kind: "levantar" });
  /** The hand's first tile goes to the pozo for another. */
  swap = () => this.move({ kind: "cambiar" });
  layDown = (lays: Lay[]) =>
    this.move({
      kind: "bajar",
      lays: lays.map((x) => ({ tiles: x.tiles.map(body), meld: x.meld })),
    });
  /** Throw a tile, which ends the turn. */
  throwTile = (tile: Tile) => this.move({ kind: "tirar", tile: body(tile) });

  private async move(move: Partial<BurakoPlay> & Pick<BurakoPlay, "kind">): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/burako/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { lays: [], ...move, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
