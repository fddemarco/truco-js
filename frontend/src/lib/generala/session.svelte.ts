/**
 * A generala partida in this browser: the table kit's session (`$lib/table`) plus its two moves
 * (roll, write a box) and its beats: every roll takes as long as the dice need to land, and a
 * box written, the time to read it.
 */
import { paceOf } from "$lib/animation";
import { api } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import { profile } from "$lib/profile.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { tossLeft, tossPace } from "$lib/stage/dice/toss";
import type { Box, GeneralaEvent, GeneralaPlay, GeneralaStepView, GeneralaView } from "./types";

export interface GeneralaBeat extends Beat<GeneralaView> {
  events: GeneralaEvent[];
}

const THINK_MS = 350; // another player, before a roll or a box
const LOOK_MS = 550; // their dice, before the next move
const WRITE_MS = 1100; // what they wrote
const START_MS = 700;
const SERVIDA_MS = 1800;

/** The factor on a throw's times at this table. */
export const paceAt = (view: Pick<GeneralaView, "seats">): number =>
  tossPace(paceOf(profile.timing), view.seats.length);

let nextId = 1;

/** One beat per step. `shaken`: how long ago our own throw began to shake, if it is ours. */
export function stepBeat(
  step: GeneralaStepView,
  me: number | null,
  shaken: number | null = null,
): GeneralaBeat {
  const kind = step.events[0]?.kind ?? "reparto";
  const mine = step.seat === me;
  const think = kind === "reparto" || mine ? 0 : THINK_MS;
  let ms = START_MS;
  if (kind === "tirar") {
    ms = 1000 * paceAt(step.view) * tossLeft(mine ? shaken : null) + (mine ? 0 : LOOK_MS);
    if (step.events.some((e) => e.kind === "servida")) ms += SERVIDA_MS;
  } else if (kind === "anotar") ms = mine ? 0 : WRITE_MS;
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

export class GeneralaSession extends TableSession<GeneralaView, GeneralaBeat> {
  /** When our throw began to shake (`performance.now()`), until its answer comes. */
  private shaking: number | null = null;

  protected beatsFor(next: GeneralaView, latest: GeneralaView | null, lastStep: number) {
    // Arriving mid-game: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    const shaken =
      this.shaking === null ? null : (performance.now() - this.shaking) / 1000 / paceAt(next);
    this.shaking = null;
    return next.steps
      .filter((s) => s.index > lastStep)
      .map((s, i) => stepBeat(s, next.me ?? null, i === 0 ? shaken : null));
  }

  protected override land(b: GeneralaBeat): void {
    super.land(b);
    if (b.kind === "anotar") sound("card");
  }

  /** Nothing is hidden, so sharing a device needs no curtain: the turn just goes on. */
  protected override settle(next: GeneralaView): void {
    super.settle(next);
    this.revealed = true;
  }

  override choose(seat: number): void {
    super.choose(seat);
    this.revealed = true;
  }

  async roll(keep: number[]): Promise<void> {
    this.shaking = performance.now();
    await this.move({ kind: "tirar", keep });
    this.shaking = null;
  }

  write(box: Box): Promise<void> {
    return this.move({ kind: "anotar", box });
  }

  private async move(body: Pick<GeneralaPlay, "kind"> & Partial<GeneralaPlay>): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/generala/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { keep: [], ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
