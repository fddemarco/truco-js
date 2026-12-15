/**
 * How the player drives the table. On a phone (a narrow or touch screen held upright) the table
 * is vertical and played by touch: swipe across the hand to pick a card, double tap it to play,
 * swipe down for the cantos, press and hold your own face for the seña wheel. On a desktop the
 * player picks a scheme: keyboard first (keys for everything, menus open on hover) or mouse
 * first (every canto a visible button, señas from the same wheel).
 *
 * Pure gesture maths lives here so it can be tested without a DOM.
 */
import type { GameAction } from "$lib/api/client";
import { SPOTS, type BodySpot, type Sena } from "$lib/avatar/avatar";

export const CONTROL_SCHEMES = ["keyboard", "mouse"] as const;
export type ControlScheme = (typeof CONTROL_SCHEMES)[number];
export const DEFAULT_SCHEME: ControlScheme = "keyboard";

export function isControlScheme(value: unknown): value is ControlScheme {
  return typeof value === "string" && (CONTROL_SCHEMES as readonly string[]).includes(value);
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

/** Pixels a finger travels before a touch counts as a swipe. */
export const SWIPE_PX = 36;
/** Two taps on the same card within this long play it. */
export const DOUBLE_TAP_MS = 320;

/**
 * Cards a horizontal drag moves the selection by: one per SWIPE_PX, sign by direction. The
 * selection follows the finger (dragging right picks a card further right).
 */
export function swipeSteps(dx: number, stepPx = SWIPE_PX): number {
  return Math.trunc(dx / stepPx);
}

/** Keep a selection inside a hand of `n` cards. */
export function clampIndex(i: number, n: number): number {
  return n <= 0 ? 0 : Math.min(n - 1, Math.max(0, i));
}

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

/** A tap that follows another on the same target soon enough is a double tap. */
export class TapTracker {
  private last: { key: string; at: number } | null = null;
  constructor(private windowMs = DOUBLE_TAP_MS) {}
  /** Record a tap; true if it completes a double tap (the pair is then forgotten). */
  tap(key: string, at: number): boolean {
    const double =
      this.last !== null && this.last.key === key && at - this.last.at <= this.windowMs;
    this.last = double ? null : { key, at };
    return double;
  }
  reset() {
    this.last = null;
  }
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
 * Answering a canto by touch, on the phone's table (a tap is a left click, so a mouse works the
 * same): swipe up is quiero, swipe down is no quiero, and a double tap shows a raise (the
 * legal cantos that answer by raising: retruco, vale cuatro, or the envido first); each double
 * tap shows the next one, back to the first after the highest, so one can go lower again. With
 * a raise shown, swipe up sings it and swipe down puts it away without answering.
 */
export const RAISE_ORDER = [
  "retruco",
  "vale_cuatro",
  "envido",
  "real_envido",
  "falta_envido",
] as const;

/** The raises legal now, in RAISE_ORDER: only while a canto waits for quiero or no quiero. */
export function raisesOf(actions: readonly GameAction[]): GameAction[] {
  if (!actions.some((a) => a.kind === "quiero")) return [];
  return RAISE_ORDER.flatMap((k) => actions.filter((a) => a.kind === k));
}

/** The raise shown after a double tap: the next one, back to the first after the highest. */
export function nextRaise(current: number | null, count: number): number | null {
  if (count === 0) return null;
  return current === null ? 0 : (current + 1) % count;
}

/** What a swipe does on the table. */
export type TableGesture =
  | { kind: "act"; action: GameAction }
  | { kind: "hideRaise" }
  | { kind: "cantos" }
  | { kind: "pan"; by: 1 | -1 }
  | null;

export function tableGesture(
  dir: Swipe,
  actions: readonly GameAction[],
  raise: GameAction | null,
): TableGesture {
  if (dir === "left") return { kind: "pan", by: 1 };
  if (dir === "right") return { kind: "pan", by: -1 };
  const answer = (k: string) => actions.find((a) => a.kind === k) ?? null;
  if (dir === "up") {
    if (raise) return { kind: "act", action: raise };
    const quiero = answer("quiero");
    return quiero ? { kind: "act", action: quiero } : null;
  }
  if (dir === "down") {
    if (raise) return { kind: "hideRaise" };
    const no = answer("no_quiero");
    return no ? { kind: "act", action: no } : { kind: "cantos" };
  }
  return null;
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
