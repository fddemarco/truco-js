/**
 * A batalla naval partida in this browser: the table kit's session (`$lib/table`) plus its two
 * moves (place the ships, shoot) and its beats: a volley takes as long as its shots need to
 * land and be read.
 */
import { paceOf } from "$lib/animation";
import { api } from "$lib/api/client";
import { profile } from "$lib/profile.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { firePace, volleyS } from "./show";
import type { NavalEvent, NavalPlay, NavalStepView, NavalView, Ship } from "./types";

export interface NavalBeat extends Beat<NavalView> {
  events: NavalEvent[];
}

const THINK_MS = 500; // the rival, before a shot; where one sea shows at a time, the way there
const LOOK_MS = 500; // what their shot did, before the next move
const OWN_LOOK_MS = 150;
const PASS_MS = 1200; // on a shared device, before it changes hands
const START_MS = 1100; // who shoots first
const END_MS = 900;

export const pace = () => firePace(paceOf(profile.timing));

let nextId = 1;

/** One beat per step. `shared`: the rival plays on this device too. */
export function stepBeat(step: NavalStepView, me: number | null, shared = false): NavalBeat {
  const kinds = step.events.map((e) => e.kind);
  const volley = step.events.find((e) => e.kind === "tirar");
  const mine = step.seat === me;
  const think = volley && !mine ? THINK_MS : 0;
  let ms = kinds.includes("empieza") ? START_MS : 0;
  if (volley) {
    ms = 1000 * pace() * volleyS(volley.shots ?? []) + (mine ? OWN_LOOK_MS : LOOK_MS);
    if (shared && step.view.to_act !== step.seat) ms += PASS_MS;
    if (kinds.includes("resultado")) ms += END_MS;
  }
  return {
    id: nextId++,
    seat: step.seat ?? null,
    kind: volley ? "tirar" : (kinds.at(-1) ?? "reparto"),
    ms: think + ms,
    think,
    view: step.view,
    events: step.events,
  };
}

export class NavalSession extends TableSession<NavalView, NavalBeat> {
  protected beatsFor(next: NavalView, latest: NavalView | null, lastStep: number) {
    // Arriving mid-game: the table before the moves this seat missed, then those moves.
    if (latest === null && next.base) this.view = next.base;
    return next.steps
      .filter((s) => s.index > lastStep)
      .map((s) => stepBeat(s, next.me ?? null, this.local));
  }

  /** On a shared device the next player's own view is asked for behind the curtain: what is on
   * screen has the ships of the one before. */
  protected override settle(next: NavalView): void {
    const { seat } = this;
    super.settle(next);
    if (seat !== null && this.seat !== seat) void this.refresh();
  }

  place(ships: readonly Ship[]): Promise<void> {
    return this.move({ kind: "colocar", ships: [...ships] });
  }

  fire(cells: readonly number[]): Promise<void> {
    return this.move({ kind: "tirar", cells: [...cells] });
  }

  private async move(body: Pick<NavalPlay, "kind"> & Partial<NavalPlay>): Promise<void> {
    const token = this.token;
    if (!token) return;
    await this.send(
      api.POST("/api/naval/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { ships: [], cells: [], ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
  }
}
