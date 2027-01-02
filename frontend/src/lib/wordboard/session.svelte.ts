/**
 * A game of words in this browser: the table kit's session (`$lib/table`) plus its three moves
 * (put a word down, change tiles, pass) and its beats (each turn of the others, one at a time).
 */
import { api, errorMessage } from "$lib/api/client";
import { play as sound } from "$lib/audio.svelte";
import type { Beat } from "$lib/table/beats";
import { seatHeader, TableSession, type ApiResult } from "$lib/table/session.svelte";
import { timesOf } from "$lib/times.svelte";
import type { Placed } from "./board";
import TIMES from "./times";
import type { WordboardEvent, WordboardPlay, WordboardStepView, WordboardView } from "./types";

export interface WordboardBeat extends Beat<WordboardView> {
  events: WordboardEvent[];
}

let nextId = 1;

/** One beat per step: how long it stays on screen depends on what happened. */
export function stepBeat(step: WordboardStepView, me: number | null): WordboardBeat {
  const at = timesOf("wordboard", TIMES);
  const kind = step.events[0]?.kind ?? "deal";
  const mine = step.seat === me;
  const think = kind === "deal" || mine ? 0 : at.think;
  let ms = at.quiet;
  if (kind === "deal") ms = at.deal;
  else if (mine)
    ms = 0; // our own turn shows at once: nothing to wait for
  else if (kind === "play") ms = at.word;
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

export class WordboardSession extends TableSession<WordboardView, WordboardBeat> {
  protected beatsFor(next: WordboardView, latest: WordboardView | null, lastStep: number) {
    // Arriving mid-game: the table before the turns this seat missed, then those turns.
    if (latest === null && next.base) this.view = next.base;
    return next.steps.filter((s) => s.index > lastStep).map((s) => stepBeat(s, next.me ?? null));
  }

  protected override land(b: WordboardBeat): void {
    super.land(b);
    if (b.kind === "play") sound("card");
    else if (b.kind === "deal" || b.kind === "swap") sound("shuffle");
  }

  /** Put tiles down. Answers the words that aren't in the dictionary: then nothing changed. */
  play(placed: Placed[]): Promise<string[]> {
    const tiles = placed.map(({ row, col, letter, joker }) => ({ row, col, letter, joker }));
    return this.move({ kind: "play", tiles });
  }

  /** Change tiles for others of the bag. */
  async swap(letters: string[]): Promise<void> {
    await this.move({ kind: "swap", letters });
  }

  async pass(): Promise<void> {
    await this.move({ kind: "pass" });
  }

  private async move(
    body: Pick<WordboardPlay, "kind"> & Partial<Pick<WordboardPlay, "tiles" | "letters">>,
  ): Promise<string[]> {
    const token = this.token;
    if (!token) return [];
    const res = await this.reach(
      api.POST("/api/wordboard/{game_id}/play", {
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
