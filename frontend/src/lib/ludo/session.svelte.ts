/**
 * A ludo partida in this browser: the table kit's session (`$lib/table`) plus its two moves
 * (roll, move a token) and its beats: a roll takes as long as the die needs to land, a move as
 * long as the token needs to walk.
 */
import { paceOf } from "$lib/animation";
import { api } from "$lib/api/client";
import { profile } from "$lib/profile.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { ludoPace, moveSeconds, rollLeft, type Hop } from "./show";
import type { LudoEvent, LudoPlay, LudoStepView, LudoView } from "./types";

export interface LudoBeat extends Beat<LudoView> {
  events: LudoEvent[];
}

const THINK_MS = 250; // another player, before a roll or a move
const LOOK_MS = 250; // the number, before the token goes
const NEWS_MS = 900; // a turn passed or lost: the time to read why
const START_MS = 700;

/** The factor on this table's times. */
export const paceAt = (view: Pick<LudoView, "seats">): number =>
  ludoPace(paceOf(profile.timing), view.seats.length);

/** The move in a step's events, or null if it has none. */
export function hopOf(events: readonly LudoEvent[]): Hop | null {
  const e = events.find((x) => x.kind === "mover");
  if (!e) return null;
  return {
    seat: e.seat!,
    token: e.token!,
    start: e.start!,
    end: e.end!,
    eaten: events
      .filter((x) => x.kind === "comer")
      .map((x) => ({ seat: x.target!, token: x.token!, start: x.start! })),
  };
}

let nextId = 1;

/** One beat per step. `shaken`: how long ago our own throw began to shake, if it is ours. */
export function stepBeat(
  step: LudoStepView,
  me: number | null,
  shaken: number | null = null,
): LudoBeat {
  const kind = step.events[0]?.kind ?? "reparto";
  const mine = step.seat === me;
  const hop = hopOf(step.events);
  const think = mine || kind === "reparto" ? 0 : THINK_MS;
  let ms = START_MS;
  if (kind === "tirar") {
    ms = 1000 * paceAt(step.view) * rollLeft(mine ? shaken : null) + LOOK_MS;
    if (step.events.length > 1) ms += NEWS_MS;
  } else if (hop) ms = 1000 * paceAt(step.view) * moveSeconds(hop) + (hop.eaten.length ? 300 : 80);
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

export class LudoSession extends TableSession<LudoView, LudoBeat> {
  /** When our throw began to shake (`performance.now()`), until its answer comes. */
  private shaking: number | null = null;

  protected beatsFor(next: LudoView, latest: LudoView | null, lastStep: number) {
    // Arriving mid-game: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    const shaken =
      this.shaking === null ? null : (performance.now() - this.shaking) / 1000 / paceAt(next);
    this.shaking = null;
    return next.steps
      .filter((s) => s.index > lastStep)
      .map((s, i) => stepBeat(s, next.me ?? null, i === 0 ? shaken : null));
  }

  /** The same version for another seat of this device has that seat's hint. */
  protected override refreshed(_: LudoView, next: LudoView): LudoView {
    return next;
  }

  /**
   * Nothing is hidden, so sharing a device needs no curtain: the turn just goes on. The next
   * player may roll at once, so the table is already theirs before the server is asked for
   * their own view (whose answer would otherwise replace the table without showing the throw).
   */
  protected override settle(next: LudoView): void {
    const before = this.seat;
    super.settle(next);
    this.revealed = true;
    if (this.seat === before || next.me === this.seat) return;
    this.view = this.latest = { ...next, me: this.seat, hint: null };
    if (next.assisted) void this.refresh();
  }

  override choose(seat: number): void {
    super.choose(seat);
    this.revealed = true;
  }

  async roll(): Promise<void> {
    this.shaking = performance.now();
    await this.move({ kind: "tirar" });
    this.shaking = null;
  }

  advance(token: number): Promise<void> {
    return this.move({ kind: "mover", token });
  }

  private async move(body: Omit<LudoPlay, "since">): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/ludo/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
