/**
 * A backgammon partido in this browser: the table kit's session (`$lib/table`) plus its moves
 * (roll, a turn's moves, the cube) and its beats: a roll takes as long as the dice need to land,
 * and the rival's turn, the time to follow each checker.
 */
import { paceOf } from "$lib/animation";
import { api } from "$lib/api/client";
import { profile } from "$lib/profile.svelte";
import { tossLeft } from "$lib/stage/dice/toss";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Move } from "./rules";
import { MOVE_S, paceFrom } from "./show";
import type { BackgammonEvent, BackgammonPlay, BackgammonStepView, BackgammonView } from "./types";

export interface BackgammonBeat extends Beat<BackgammonView> {
  events: BackgammonEvent[];
}

// The server waits about these times before the next partida: SHOW_MS in the backend's
// `app/games/backgammon/session.py`.
const THINK_MS = 350; // another player, before a roll or a move
const LOOK_MS = 600; // their dice, before they move
const START_LOOK_MS = 1600; // who starts, and why
const SETTLE_MS = 350; // after their last checker
const END_MS = 1200; // the last checker off, before the result covers the board
const SAY_MS = 1500; // a pass, the cube

/** The factor on the table's times. */
export const pace = (): number => paceFrom(paceOf(profile.timing));

let nextId = 1;

/** One beat per step. `shaken`: how long ago our own throw began to shake, if it is ours. */
export function stepBeat(
  step: BackgammonStepView,
  me: number | null,
  shaken: number | null = null,
): BackgammonBeat {
  const kind = step.events[0]?.kind ?? "reparto";
  const mine = step.seat === me;
  const think = mine || kind === "reparto" ? 0 : THINK_MS;
  const toss = 1000 * pace() * tossLeft(mine ? shaken : null);
  const over = step.events.some((e) => e.kind === "fin");
  let ms = SAY_MS;
  if (!step.events.length) ms = 0;
  else if (kind === "reparto") ms = toss + START_LOOK_MS;
  else if (kind === "tirar") ms = toss + (mine ? 0 : LOOK_MS);
  else if (kind === "mover") {
    const moves = step.events[0].moves?.length ?? 0;
    ms = (mine ? 0 : 1000 * pace() * MOVE_S * moves + SETTLE_MS) + (over ? END_MS : 0);
  }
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

export class BackgammonSession extends TableSession<BackgammonView, BackgammonBeat> {
  /** When our throw began to shake (`performance.now()`), until its answer comes. */
  private shaking: number | null = null;

  protected override beatsFor(
    next: BackgammonView,
    latest: BackgammonView | null,
    lastStep: number,
  ): BackgammonBeat[] {
    // Arriving mid-game: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    const shaken =
      this.shaking === null ? null : (performance.now() - this.shaking) / 1000 / pace();
    this.shaking = null;
    return next.steps
      .filter((s) => s.index > lastStep)
      .map((s, i) => stepBeat(s, next.me ?? null, i === 0 ? shaken : null));
  }

  /** Nothing is hidden, so sharing a device needs no curtain: the turn just goes on. */
  protected override settle(next: BackgammonView): void {
    super.settle(next);
    this.revealed = true;
  }

  override choose(seat: number): void {
    super.choose(seat);
    this.revealed = true;
  }

  async roll(): Promise<void> {
    this.shaking = performance.now();
    await this.play("tirar");
    this.shaking = null;
  }

  move(moves: readonly Move[]): Promise<void> {
    return this.play("mover", moves);
  }

  async play(kind: BackgammonPlay["kind"], moves: readonly Move[] = []): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/backgammon/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { kind, moves: [...moves], since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
