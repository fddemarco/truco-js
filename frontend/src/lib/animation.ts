/**
 * Move animations: every card played or canto said takes one beat on screen, so a burst of bot
 * moves reads like a real table. A bot first "thinks" (dots over its head), then acts: 1-2 s in
 * all. The server sends each move as a step with the table right after it (`StepView`), so a
 * beat only has to show that table: nothing is rebuilt here. Pure helpers plus a small timed
 * queue; the play page owns the queue and `GameTable` draws the current beat.
 *
 * How long each event is shown is in `$lib/truco/times`, at the normal pace. The player's timing (`Timing`, Ajustes > Velocidad) has
 * three independent sliders: the animations' speed scales every time here but the cantos' (and
 * the table's CSS animations by the same factor, `--pace`); the cantos' one scales theirs; and a seña seen stays at least its own time (`$lib/senas/display`).
 */
import type { CardModel, GameEvent, GameView, StepView } from "$lib/api/client";
import type { Beat as TableBeat } from "$lib/table/beats";
import { timeOfKind, timesOf } from "$lib/times.svelte";
import TIMES from "$lib/truco/times";

/** A bot's move is this much shorter than a person's: it had its time to think. */
const BOT_LESS_MS = 50;
/** How long a canto lasts with everything at its normal length. */
const ACT_MS = 650;
/** A new deal starts with the last mano's cards going back to the mazo. */
export const SWEEP_MS = 900;
/** Between two numbers said in the envido, as each bubble comes up. */
export const staggerMs = (): number => timesOf("truco", TIMES).numeros;

/**
 * The game speed the server knows: how long the table waits before dealing the next mano. The
 * player picks a pace instead (`Timing.animations`), sent as the nearest of these.
 */
export const SPEEDS = ["normal", "fast", "instant"] as const;
export type Speed = (typeof SPEEDS)[number];

/** The player's timing at the table (Ajustes > Velocidad): three independent sliders. */
export interface Timing {
  /**
   * How many times faster than normal the table moves: shuffles, deals, cards played and taken
   * to the mazo, announcements, a bot's thinking. 2 is the old "Rápida".
   */
  animations: number;
  /**
   * How long the cantos (truco, quiero, envido, a tanto...) stay on screen. In ms, but each has a
   * time of its own ($lib/truco/times): this over the default is how many times that they last.
   */
  cantoMs: number;
  /** The least time a seña stays on screen once seen, in ms (it lasts as long as it is held). */
  senaMs: number;
}

/** A slider's range and step. */
export interface Range {
  min: number;
  max: number;
  step: number;
}

export const TIMING_RANGES: Record<keyof Timing, Range> = {
  animations: { min: 0.5, max: 5, step: 0.25 },
  cantoMs: { min: 200, max: 2500, step: 50 },
  senaMs: { min: 100, max: 2000, step: 50 },
};

/**
 * Animations at the old "Rápida" (twice the normal speed); cantos 0.2 s longer than they were
 * there (a human's canto took 0.35 s, too quick to read); señas at least 0.1 s, a few frames.
 */
export const DEFAULT_TIMING: Timing = { animations: 2, cantoMs: 550, senaMs: 100 };

/** Every time at its normal length, and the least seña. */
export const NORMAL_TIMING: Timing = { animations: 1, cantoMs: ACT_MS, senaMs: 100 };

/** A slider's value from untrusted data: on the range and its steps, or the fallback. */
export function onRange(raw: unknown, range: Range, fallback: number): number {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return fallback;
  const steps = Math.round(
    (Math.min(range.max, Math.max(range.min, raw)) - range.min) / range.step,
  );
  return Number((range.min + steps * range.step).toFixed(4));
}

/** The factor on every animation time (not the cantos'): 1 / the animations' speed. */
export function paceOf(timing: Timing): number {
  return 1 / timing.animations;
}

/**
 * The server speed nearest to the animations' pace (normal 1, fast 0.5, instant 0.2), for how
 * long a new game waits before each deal.
 */
export function speedOf(timing: Timing): Speed {
  const pace = paceOf(timing);
  return pace > 0.75 ? "normal" : pace > 0.35 ? "fast" : "instant";
}

/** A truco beat: a card played, a canto said or an announcement, with its event. */
export interface Beat extends TableBeat<GameView> {
  card?: CardModel | null;
  number?: number | null;
  points?: number[] | null;
  /** The event it shows. */
  event: GameEvent;
}

/** Cantos said loud: bigger, louder text. */
export const LOUD = new Set([
  "truco",
  "retruco",
  "vale_cuatro",
  "envido",
  "real_envido",
  "falta_envido",
  "flor",
  "contraflor",
  "contraflor_al_resto",
]);

/**
 * Moves said out loud: their beat lasts the player's canto time (`Timing.cantoMs`), after the
 * bot's thinking. Leaving the mano is a move of the cards, timed with the animations.
 */
export const SAID = new Set([
  ...LOUD,
  "quiero",
  "no_quiero",
  "son_buenas",
  "declarar",
  "reclamar",
  "objetar",
  "pedir_perdon",
  "aceptar_perdon",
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
  "flor_resuelta",
  "ronda",
  "fin_mano",
  "reparto",
  "resultado",
]);

/** Moves that take a player out of the mano: their cards go to the mazo. */
export const LEAVE = new Set(["me_voy_al_mazo", "nos_vamos_al_mazo", "tapar"]);

/** Announcements, shown in the middle of the table rather than by a player. */
export const BANNERS = new Set([
  "ronda",
  "envido_resuelto",
  "flor_resuelta",
  "fin_mano",
  "reparto",
  "resultado",
]);

/** Bot thinking time: spread over its range, but fixed per beat so it can be tested. */
function thinkFor(id: number): number {
  const { piensa, duda } = timesOf("truco", TIMES);
  return piensa + ((id * 7919) % 10) * (duda / 9);
}

/** How long a move's own words or cards are on screen, without the thinking. */
export function shownMs(kind: string, timing: Timing, bot = false): number {
  const key = timeOfKind(TIMES, kind) as keyof typeof TIMES | null;
  const ms = timesOf("truco", TIMES)[key ?? "carta"];
  if (SAID.has(kind)) return (ms * timing.cantoMs) / DEFAULT_TIMING.cantoMs;
  return Math.max(0, ms - (bot ? BOT_LESS_MS : 0)) * paceOf(timing);
}

let lastId = 0;

/**
 * One beat per animated event of each step, showing that step's table. A move and what it sets
 * off (a ronda closing, the end of the mano) are one step, so its beats share the table.
 * Steps with nothing to animate (señas, bookkeeping) are folded into the next step's table.
 * `bots` are the seats played by bots: they think first. `timing` is the player's: its pace
 * scales every time but a canto's, which lasts its own time.
 */
export function stepBeats(
  steps: StepView[],
  bots: Set<number> = new Set(),
  timing: Timing = NORMAL_TIMING,
): Beat[] {
  return steps.flatMap((step) => beats(step.events, step.view, bots, timing));
}

function beats(events: GameEvent[], view: GameView, bots: Set<number>, timing: Timing): Beat[] {
  const pace = paceOf(timing);
  return events
    .filter((e) => ANIMATED.has(e.kind))
    .map((e) => {
      const id = ++lastId;
      const seat = e.seat ?? null;
      const banner = BANNERS.has(e.kind);
      const think = !banner && seat !== null && bots.has(seat) ? thinkFor(id) : 0;
      let ms = think * pace + shownMs(e.kind, timing, think > 0);
      // Strict mode says every number with the result: one after another, then the winner.
      if (e.kind === "envido_resuelto" && view.mode === "strict") {
        ms += pace * staggerMs() * Object.keys(view.envido?.tantos ?? {}).length;
      }
      return {
        id,
        seat,
        kind: e.kind,
        card: e.card,
        number: e.number,
        points: e.points,
        ms: Math.round(ms),
        think: Math.round(think * pace),
        event: e,
        view,
      };
    });
}

/** A timing slider's value as the player reads it: "2×" for the animations and cantos, or "0.3 s". */
export function timingLabel(key: keyof Timing, value: number, locale: string): string {
  const n = (x: number) => x.toLocaleString(locale, { maximumFractionDigits: 2 });
  if (key === "cantoMs") return `${n(value / DEFAULT_TIMING.cantoMs)}×`;
  return key === "animations" ? `${n(value)}×` : `${n(value / 1000)} s`;
}
