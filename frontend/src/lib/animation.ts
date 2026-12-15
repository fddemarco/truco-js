/**
 * Move animations: every card played or canto said takes one beat on screen, so a burst of bot
 * moves reads like a real table. A bot first "thinks" (dots over its head), then acts: 1-2 s in
 * all. The server sends each move as a step with the table right after it (`StepView`), so a
 * beat only has to show that table: nothing is rebuilt here. Pure helpers plus a small timed
 * queue; the play page owns the queue and `GameTable` draws the current beat.
 *
 * Every time here is the normal pace. The player's game speed (`Speed`, in the profile per table
 * size) scales
 * them all by its `PACE`, and the table's CSS animations by the same factor (`--pace`).
 */
import type { CardModel, GameEvent, GameView, StepView } from "$lib/api/client";

/** How long the move itself (card flight, words) is on screen. */
export const ACT_MS = 650;
/** A human's own move: no thinking, just the move. */
export const HUMAN_MS = 700;
/** Announcements (ronda won, envido result, end of the mano, new deal) stay long enough to read. */
export const BANNER_MS = 1600;
/** Between two numbers said in the envido, as each bubble comes up. */
export const ENVIDO_STAGGER_MS = 300;
/** A new deal: the last mano's cards go back to the mazo (SWEEP_MS), then out to everyone. */
export const SWEEP_MS = 900;
const DEAL_MS = SWEEP_MS + 1500;
/** A bot thinks this long before it acts, so each of its moves takes 1-2 s. */
const THINK_MS: [number, number] = [450, 1350];

/** The game speed: how long moves and announcements stay on screen. */
export const SPEEDS = ["normal", "fast", "instant"] as const;
export type Speed = (typeof SPEEDS)[number];

/** Tables by size: each keeps its own speed, since a bigger table has more to follow. */
export const TABLE_SIZES = ["1v1", "2v2", "3v3"] as const;
export type TableSize = (typeof TABLE_SIZES)[number];

/** A 1 v 1 plays fastest; a 3 v 3, with six players and señas to read, at an easy pace. */
export const DEFAULT_SPEEDS: Record<TableSize, Speed> = {
  "1v1": "instant",
  "2v2": "fast",
  "3v3": "normal",
};

/** The table size for a number of players (2, 4 or 6). */
export function tableSize(players: number): TableSize {
  return players <= 2 ? "1v1" : players <= 4 ? "2v2" : "3v3";
}

/** Each speed's factor on every beat and animation time. */
export const PACE: Record<Speed, number> = { normal: 1, fast: 0.5, instant: 0.2 };

export function isSpeed(s: unknown): s is Speed {
  return SPEEDS.includes(s as Speed);
}

export interface Beat {
  /** Unique within a page, to restart CSS animations. */
  id: number;
  seat: number | null;
  kind: string;
  card?: CardModel | null;
  number?: number | null;
  points?: number[] | null;
  /** Total time on screen. */
  ms: number;
  /** The first part of it, before the move shows: the player thinking. */
  think: number;
  /** The event it shows. */
  event: GameEvent;
  /** The table once the move is made, as the server saw it (see `stepBeats`). */
  view: GameView;
}

/** Cantos said loud: bigger, louder text. */
export const LOUD = new Set([
  "truco",
  "retruco",
  "vale_cuatro",
  "envido",
  "real_envido",
  "falta_envido",
]);

/** Events shown as a beat. Others (señas, internal bookkeeping) just update the table. */
const ANIMATED = new Set([
  ...LOUD,
  "jugar",
  "quiero",
  "no_quiero",
  "son_buenas",
  "declarar",
  "me_voy_al_mazo",
  "nos_vamos_al_mazo",
  "tapar",
  "mostrar",
  "reclamar",
  "objetar",
  "pedir_perdon",
  "aceptar_perdon",
  "envido_resuelto",
  "ronda",
  "fin_mano",
  "reparto",
  "resultado",
]);

/** Moves that take a player out of the mano: their cards go to the mazo. */
export const LEAVE = new Set(["me_voy_al_mazo", "nos_vamos_al_mazo", "tapar"]);

/** Announcements, shown in the middle of the table rather than by a player. */
export const BANNERS = new Set(["ronda", "envido_resuelto", "fin_mano", "reparto", "resultado"]);

/** Bot thinking time: spread over THINK_MS, but fixed per beat so it can be tested. */
function thinkFor(id: number): number {
  const [lo, hi] = THINK_MS;
  return lo + ((id * 7919) % 10) * ((hi - lo) / 9);
}

/**
 * Whether `next` should replace `latest`. Responses can arrive out of order (a poll sent before
 * an action can answer after it), and an older view must never replace a newer one: its events
 * would not line up and every recent move would replay.
 */
export function isNewer(latest: GameView | null, next: GameView): boolean {
  if (latest === null || next.id !== latest.id || next.me !== latest.me) return true;
  return next.version > latest.version;
}

let lastId = 0;

/**
 * One beat per animated event of each step, showing that step's table. A move and what it sets
 * off (a ronda closing, the end of the mano) are one step, so its beats share the table.
 * Steps with nothing to animate (señas, bookkeeping) are folded into the next step's table.
 * `bots` are the seats played by bots: they think first. `pace` scales every time (see PACE).
 */
export function stepBeats(steps: StepView[], bots: Set<number> = new Set(), pace = 1): Beat[] {
  return steps.flatMap((step) => beats(step.events, step.view, bots, pace));
}

function beats(events: GameEvent[], view: GameView, bots: Set<number>, pace: number): Beat[] {
  return events
    .filter((e) => ANIMATED.has(e.kind))
    .map((e) => {
      const id = ++lastId;
      const seat = e.seat ?? null;
      const banner = BANNERS.has(e.kind);
      const think = !banner && seat !== null && bots.has(seat) ? thinkFor(id) : 0;
      let ms =
        e.kind === "reparto" ? DEAL_MS : banner ? BANNER_MS : think ? think + ACT_MS : HUMAN_MS;
      // Strict mode says every number with the result: one after another, then the winner.
      if (e.kind === "envido_resuelto" && view.mode === "strict") {
        ms += ENVIDO_STAGGER_MS * Object.keys(view.envido?.tantos ?? {}).length;
      }
      return {
        id,
        seat,
        kind: e.kind,
        card: e.card,
        number: e.number,
        points: e.points,
        ms: Math.round(ms * pace),
        think: Math.round(think * pace),
        event: e,
        view,
      };
    });
}

/**
 * Plays beats one at a time. `onBeat(beat)` fires as each one starts; `onIdle()` once the queue
 * is empty again.
 */
export class BeatQueue {
  private queue: Beat[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private onBeat: (beat: Beat) => void,
    private onIdle: () => void,
  ) {}

  get busy(): boolean {
    return this.timer !== null;
  }

  push(more: Beat[]): void {
    this.queue.push(...more);
    if (!this.busy) this.next();
  }

  private next(): void {
    const beat = this.queue.shift();
    if (!beat) {
      this.timer = null;
      this.onIdle();
      return;
    }
    this.onBeat(beat);
    this.timer = setTimeout(() => this.next(), beat.ms);
  }

  stop(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.queue = [];
  }
}
