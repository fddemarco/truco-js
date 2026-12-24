/**
 * How the player drives the table. Cards and cantos act at once: a click, a tap or their key
 * makes the move (a card can also be dragged onto the felt, as in every digital card game).
 * Señas are the one held input: they start once held SENA_PRESS_MS and last until let go.
 *
 * The moves sit in a poker-style panel whose slots never move (panelSlots): the envido row
 * above, like a raise's bet sizes, and the main row below, like fold / call / raise.
 *
 * Pure maths lives here so it can be tested without a DOM.
 */
import type { CardModel, GameAction } from "$lib/api/client";
import { SPOTS, type BodySpot, type Sena } from "$lib/avatar/avatar";

/** How long a seña is held before it starts: a brush of a key or a finger makes none. */
export const SENA_PRESS_MS = 200;
/** Pixels a press may wander and still be a press (beyond it, a card is being dragged). */
export const PRESS_SLOP_PX = 8;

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

/**
 * The action panel's slots, which never move (a slot with nothing legal stays, invisible):
 * - envido: Envido, Real envido, Falta envido, the bet sizes over the raise (falta is the
 *   all-in), legal to open or to raise an envido;
 *   At a table with flor they are Flor, Contraflor and Contraflor al resto while one is sung
 *   or waits for an answer (`flor`): the same places and the same keys;
 * - fold: No quiero, else Son buenas (while declaring), else the mazo (poker's fold);
 * - call: Quiero, else Aceptar perdón, else the viewer's real tanto (while declaring);
 * - raise: the next truco level (Truco, Quiero retruco, Quiero vale cuatro);
 * - extras: the rarer moves (the interactive mode's, a truco level past the next one, which
 *   skips the chain (irregular, 12.3: the rivals may object), the mazo when the fold slot holds
 *   an answer, other numbers to declare), in a row of their own.
 */
export interface PanelSlots {
  /** The envido row holds the flor's cantos. */
  flor: boolean;
  envido: [GameAction | null, GameAction | null, GameAction | null];
  fold: GameAction | null;
  call: GameAction | null;
  raise: GameAction | null;
  extras: GameAction[];
  /** Numbers to declare besides the real tanto (a farol, open to reclamo, 11.8). */
  numbers: GameAction[];
}

const EXTRA_ORDER = [
  "retruco",
  "vale_cuatro",
  "me_voy_al_mazo",
  "nos_vamos_al_mazo",
  "son_buenas",
  "pedir_perdon",
  "objetar",
  "reclamar",
  "mostrar",
  "tapar",
] as const;

const FLOR_ROW = ["flor", "contraflor", "contraflor_al_resto"] as const;

export function panelSlots(
  actions: readonly GameAction[],
  tanto: number | null,
  florPending = false,
): PanelSlots {
  const of = (kind: string) => actions.find((a) => a.kind === kind) ?? null;
  const declarations = actions.filter((a) => a.kind === "declarar");
  const real = declarations.find((d) => d.number === tanto) ?? null;
  const fold =
    of("no_quiero") ?? of("son_buenas") ?? of("me_voy_al_mazo") ?? of("nos_vamos_al_mazo");
  const call = of("quiero") ?? of("aceptar_perdon") ?? real;
  const raise = of("truco") ?? of("retruco") ?? of("vale_cuatro");
  const shown = new Set([fold, call, raise]);
  const flor = florPending || FLOR_ROW.some((kind) => of(kind));
  return {
    flor,
    envido: flor
      ? [of("flor"), of("contraflor"), of("contraflor_al_resto")]
      : [of("envido"), of("real_envido"), of("falta_envido")],
    fold,
    call,
    raise,
    extras: EXTRA_ORDER.map(of).filter((a): a is GameAction => a !== null && !shown.has(a)),
    numbers: declarations.filter((d) => d !== real),
  };
}

const sameCard = (a: CardModel, b: CardModel) => a.number === b.number && a.suit === b.suit;

/**
 * The hand as dealt this mano, so each card keeps its key (card1, card2, card3) after others
 * are played: with S D F on cards 1 2 3, playing the second leaves S and F on the other two.
 * `dealt` is the last answer for this mano ([] on a new one); a card that wasn't in it (a new
 * deal, a card a power changed) starts the slots again from the hand.
 */
export function keptSlots(dealt: readonly CardModel[], hand: readonly CardModel[]): CardModel[] {
  const kept = hand.length > 0 && hand.every((c) => dealt.some((d) => sameCard(c, d)));
  return kept ? [...dealt] : [...hand];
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
