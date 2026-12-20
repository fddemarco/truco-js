/**
 * How the player drives the table. One rule for every move, on every device: press and hold it
 * until it fills (HOLD_MS), let go early to take it back. Cards, cantos and señas, by mouse,
 * finger or key, all confirm the same way; a card can also be dragged onto the felt, as in
 * every digital card game, and dropping it there is its confirmation. The player may switch to
 * one touch (`confirm: "tap"`): a press then acts at once. Señas always need SENA_PRESS_MS
 * held to start, then last as long as they are held.
 *
 * The moves sit in a poker-style panel whose slots never move (panelSlots): the envido row
 * above, like a raise's bet sizes, and the main row below, like fold / call / raise.
 *
 * Pure maths lives here so it can be tested without a DOM.
 */
import type { GameAction } from "$lib/api/client";
import { SPOTS, type BodySpot, type Sena } from "$lib/avatar/avatar";

export const CONFIRM_MODES = ["hold", "tap"] as const;
export type ConfirmMode = (typeof CONFIRM_MODES)[number];
export const DEFAULT_CONFIRM: ConfirmMode = "hold";

export function isConfirmMode(value: unknown): value is ConfirmMode {
  return typeof value === "string" && (CONFIRM_MODES as readonly string[]).includes(value);
}

/** How long a move is held to confirm it (cards and cantos). */
export const HOLD_MS = 300;
/** How long a seña is held before it starts: a brush of a key or a finger makes none. */
export const SENA_PRESS_MS = 200;
/** Pixels a press may wander and still be a press (beyond it, a card is being dragged). */
export const PRESS_SLOP_PX = 8;

/** The hold a move needs before it is made, in ms (0: at once). */
export function holdMs(mode: ConfirmMode): number {
  return mode === "tap" ? 0 : HOLD_MS;
}

/**
 * A press that confirms once held long enough: `start` arms it, `cancel` takes it back, and
 * `fire` runs after `ms` (at once for 0). One press at a time; a new start replaces the old.
 */
export class Hold<T> {
  private timer: ReturnType<typeof setTimeout> | null = null;
  current: T | null = null;
  constructor(private fire: (what: T) => void) {}
  start(what: T, ms: number) {
    this.cancel();
    if (ms <= 0) {
      this.fire(what);
      return;
    }
    this.current = what;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.current = null;
      this.fire(what);
    }, ms);
  }
  /** Take the press back; true if one was still waiting. */
  cancel(): boolean {
    const waiting = this.timer !== null;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.current = null;
    return waiting;
  }
}

/**
 * A seña held on a key, a button or the wheel: it starts once held SENA_PRESS_MS (`onStart`
 * shows it on the viewer's face) and lasts until it is let go; `release` says what was made,
 * if it started, and for how long it was shown.
 */
export class SenaPress {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private since: number | null = null;
  current: { sena: Sena; spot: BodySpot } | null = null;
  constructor(private onStart: (made: { sena: Sena; spot: BodySpot }) => void) {}
  press(sena: Sena, spot: BodySpot = SPOTS[sena][0]) {
    this.cancel();
    const made = { sena, spot };
    this.current = made;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.since = Date.now();
      this.onStart(made);
    }, SENA_PRESS_MS);
  }
  /** Whether the seña held has started (is on the face). */
  get started(): boolean {
    return this.since !== null;
  }
  /** Let go: the seña made and its length, or null if it was let go before it started. */
  release(): { sena: Sena; spot: BodySpot; durationMs: number } | null {
    const made =
      this.current && this.since !== null
        ? { ...this.current, durationMs: senaDuration(Date.now() - this.since) }
        : null;
    this.cancel();
    return made;
  }
  /** Drop the seña without making it. */
  cancel() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.since = null;
    this.current = null;
  }
}

/** Whether a dragged card has left the hand far enough up to land on the felt. */
export function droppedOnFelt(dy: number, cardHeight: number): boolean {
  return dy < -0.6 * cardHeight;
}

/** The same move: a card by its face, a number by its value, anything else by its kind. */
export function sameAction(a: GameAction | null, b: GameAction | null): boolean {
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "jugar") return a.card?.number === b.card?.number && a.card?.suit === b.card?.suit;
  if (a.kind === "declarar") return a.number === b.number;
  if (a.kind === "sena") return a.sena === b.sena;
  return true;
}

/**
 * The action panel's slots, which never move (a slot with nothing legal stays, invisible):
 * - envido: Envido, Real envido, Falta envido, the bet sizes over the raise (falta is the
 *   all-in), legal to open or to raise an envido;
 * - fold: No quiero, else Son buenas (while declaring), else the mazo (poker's fold);
 * - call: Quiero, else Aceptar perdón, else the viewer's real tanto (while declaring);
 * - raise: the next truco level (Truco, Quiero retruco, Quiero vale cuatro);
 * - extras: the rarer moves (the interactive mode's, the mazo when the fold slot holds an
 *   answer, other numbers to declare), in a row of their own.
 */
export interface PanelSlots {
  envido: [GameAction | null, GameAction | null, GameAction | null];
  fold: GameAction | null;
  call: GameAction | null;
  raise: GameAction | null;
  extras: GameAction[];
  /** Numbers to declare besides the real tanto (a farol, open to reclamo, 11.8). */
  numbers: GameAction[];
}

const EXTRA_ORDER = [
  "me_voy_al_mazo",
  "nos_vamos_al_mazo",
  "son_buenas",
  "pedir_perdon",
  "objetar",
  "reclamar",
  "mostrar",
  "tapar",
] as const;

export function panelSlots(actions: readonly GameAction[], tanto: number | null): PanelSlots {
  const of = (kind: string) => actions.find((a) => a.kind === kind) ?? null;
  const declarations = actions.filter((a) => a.kind === "declarar");
  const real = declarations.find((d) => d.number === tanto) ?? null;
  const fold =
    of("no_quiero") ?? of("son_buenas") ?? of("me_voy_al_mazo") ?? of("nos_vamos_al_mazo");
  const call = of("quiero") ?? of("aceptar_perdon") ?? real;
  const raise = of("truco") ?? of("retruco") ?? of("vale_cuatro");
  const shown = new Set([fold, call, raise]);
  return {
    envido: [of("envido"), of("real_envido"), of("falta_envido")],
    fold,
    call,
    raise,
    extras: EXTRA_ORDER.map(of).filter((a): a is GameAction => a !== null && !shown.has(a)),
    numbers: declarations.filter((d) => d !== real),
  };
}

/** The table's layout: "mobile" is the vertical touch table. */
export type TableLayout = "desktop" | "mobile";

/**
 * Phones: narrow screens, and touch screens too short to hold the desktop table (a phone on its
 * side, which is then asked to turn upright).
 */
export const MOBILE_QUERY = "(max-width: 767px), (pointer: coarse) and (max-height: 500px)";
/** A phone on its side: the vertical table needs it upright. */
export const SIDEWAYS_QUERY =
  "(pointer: coarse) and (orientation: landscape) and (max-height: 500px)";

export type Swipe = "down" | "up" | "left" | "right" | null;

/** The direction of a finished drag, if it went far enough and mostly one way. */
export function swipeDirection(dx: number, dy: number, minPx = 60): Swipe {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < minPx) return null;
  // Diagonal drags are ambiguous: one axis must clearly win.
  if (ay > ax * 1.4) return dy > 0 ? "down" : "up";
  if (ax > ay * 1.4) return dx > 0 ? "right" : "left";
  return null;
}

/**
 * The seña wheel, clockwise from the top. Señas sit roughly where they are made on the face
 * as the viewer sees it: brows up top, the nose in the middle-top, the mouth family below.
 * The signaller's right is the viewer's left (C.1), so the right eye and right corner of the
 * mouth sit on the left of the wheel.
 */
export const SENA_WHEEL: Sena[] = [
  "sena_01", // cejas: top
  "sena_12", // nariz
  "sena_04", // comisura izquierda: right
  "sena_06", // labios
  "sena_07", // boca: bottom
  "sena_05", // labio inferior
  "sena_03", // comisura derecha: left
  "sena_02", // ojo derecho
];

/** The wheel's dead centre, in px: releasing there sends nothing. */
export const WHEEL_DEADZONE = 28;

/**
 * The slice of the wheel under a pointer offset (dx right, dy down from the centre), or null
 * inside the dead centre. Slice 0 is centred on the top and they go clockwise.
 */
export function wheelSlice(dx: number, dy: number, slices: number, deadzone = WHEEL_DEADZONE) {
  if (Math.hypot(dx, dy) < deadzone) return null;
  // 0 rad = up, growing clockwise.
  const angle = (Math.atan2(dx, -dy) + 2 * Math.PI) % (2 * Math.PI);
  const width = (2 * Math.PI) / slices;
  return Math.floor((angle + width / 2) / width) % slices;
}

/** The seña under a pointer offset on the wheel. */
export function senaAt(dx: number, dy: number): { sena: Sena; spot: BodySpot } | null {
  const i = wheelSlice(dx, dy, SENA_WHEEL.length);
  if (i === null) return null;
  const sena = SENA_WHEEL[i];
  return { sena, spot: SPOTS[sena][0] };
}

/** Where slice `i` of `n` sits on a wheel of `radius`, as an offset from the centre. */
export function slicePosition(i: number, n: number, radius: number): { x: number; y: number } {
  const a = (i * 2 * Math.PI) / n;
  return { x: Math.sin(a) * radius, y: -Math.cos(a) * radius };
}

/** How long a seña lasts: the time it was held, within what the server takes. */
export function senaDuration(ms: number): number {
  return Math.min(5000, Math.max(150, Math.round(ms)));
}

/**
 * Where a table swipe may start: the middle of the screen, away from its edges, where the
 * phone's own gestures live (back from the sides, home and notifications from the bottom and
 * top). A drag that starts in the margins is left to the system.
 */
export function inSwipeZone(x: number, y: number, width: number, height: number): boolean {
  const mx = Math.max(32, width * 0.12);
  const my = Math.max(48, height * 0.08);
  return x >= mx && x <= width - mx && y >= my && y <= height - my;
}
