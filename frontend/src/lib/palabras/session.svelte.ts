/**
 * A game of words in this browser: the table kit's session (`$lib/table`) plus its three moves
 * (put a word down, change tiles, pass) and its beats (each turn of the others, one at a time).
 */
import { api, errorMessage } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import type { Placed } from "./board";
import type { PalabrasEvent, PalabrasPlay, PalabrasStepView, PalabrasView } from "./types";

export interface PalabrasBeat extends Beat<PalabrasView> {
  events: PalabrasEvent[];
}

const THINK_MS = 500; // a bot or another player, before its word
const WORD_MS = 1300; // time to read it
const QUIET_MS = 900; // a change of tiles or a pass
const DEAL_MS = 500;

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: PalabrasStepView, me: number | null): PalabrasBeat {
  const kind = step.events[0]?.kind ?? "reparto";
  const mine = step.seat === me;
  const think = kind === "reparto" || mine ? 0 : THINK_MS;
  let ms = QUIET_MS;
  if (kind === "reparto") ms = DEAL_MS;
  else if (mine)
    ms = 0; // our own turn shows at once: nothing to wait for
  else if (kind === "jugar") ms = WORD_MS;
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

const UNKNOWN = "not in the dictionary: ";

/** The words a refused play has that aren't in the dictionary (P5.1), or null. */
export function unknownWords(error: unknown): string[] | null {
  const message = errorMessage(error);
  return message.startsWith(UNKNOWN) ? message.slice(UNKNOWN.length).split(", ") : null;
}

export class PalabrasSession extends TableSession<PalabrasView, PalabrasBeat> {
  protected beatsFor(next: PalabrasView, latest: PalabrasView | null, lastStep: number) {
    // Arriving mid-game: the table before the turns this seat missed, then those turns.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: PalabrasBeat): void {
    super.land(b);
    if (b.kind === "jugar") sound("card");
    else if (b.kind === "reparto" || b.kind === "cambiar") sound("shuffle");
  }

  /** Put tiles down. Answers the words that aren't in the dictionary: then nothing changed. */
  play(placed: Placed[]): Promise<string[]> {
    const tiles = placed.map(({ row, col, letter, comodin }) => ({ row, col, letter, comodin }));
    return this.move({ kind: "jugar", tiles });
  }

  /** Change tiles for others of the bag. */
  async swap(letters: string[]): Promise<void> {
    await this.move({ kind: "cambiar", letters });
  }

  async pass(): Promise<void> {
    await this.move({ kind: "pasar" });
  }

  private async move(
    body: Pick<PalabrasPlay, "kind"> & Partial<Pick<PalabrasPlay, "tiles" | "letters">>,
  ): Promise<string[]> {
    const token = this.token;
    if (!token) return [];
    const res = await this.reach(
      api.POST("/api/palabras/{game_id}/play", {
        params: { path: { game_id: this.gameId }, header: seatHeader(token) },
        body: { tiles: [], letters: [], ...body, since: this.since() },
      }) as Promise<ApiResult<unknown>>,
    );
    if (!res) return [];
    const unknown = res.error === undefined ? null : unknownWords(res.error);
    if (unknown) return unknown;
    await this.send(Promise.resolve(res));
    return [];
  }
}
