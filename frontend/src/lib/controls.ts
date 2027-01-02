/**
 * How the player drives the table. Cards and calls act at once: a click, a tap or their key
 * makes the move (a card can also be dragged onto the felt, as in every digital card game).
 * Signals are the one held input: they start once held SIGNAL_PRESS_MS and last until let go.
 *
 * The moves sit in a poker-style panel whose slots never move (panelSlots): the envido row
 * above, like a raise's bet sizes, and the main row below, like fold / call / raise.
 *
 * Pure maths lives here so it can be tested without a DOM.
 */
import type { CardModel, GameAction } from "$lib/api/client";
import { SPOTS, type BodySpot, type Signal } from "$lib/avatar/avatar";

/** How long a signal is held before it starts: a brush of a key or a finger makes none. */
export const SIGNAL_PRESS_MS = 200;
/** How long a signal lasts when it is only tapped, on a phone. */
export const SIGNAL_TAP_MS = 800;
/** Pixels a press may wander and still be a press (beyond it, a card is being dragged). */
export const PRESS_SLOP_PX = 8;

/**
 * A signal held on a key or a button: it starts once held SIGNAL_PRESS_MS (`onStart`
 * shows it on the viewer's face) and lasts until it is let go; `release` says what was made,
 * if it started, and for how long it was shown.
 */
export class SignalPress {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private since: number | null = null;
  current: { signal: Signal; spot: BodySpot } | null = null;
  constructor(private onStart: (made: { signal: Signal; spot: BodySpot }) => void) {}
  press(signal: Signal, spot: BodySpot = SPOTS[signal][0]) {
    this.cancel();
    const made = { signal, spot };
    this.current = made;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.since = Date.now();
      this.onStart(made);
    }, SIGNAL_PRESS_MS);
  }
  /** Whether the signal held has started (is on the face). */
  get started(): boolean {
    return this.since !== null;
  }
  /** Let go: the signal made and its length. Let go before it started, it is a tap: a signal of
   * `tapMs`, or none (null) where taps make none. */
  release(
    tapMs: number | null = null,
  ): { signal: Signal; spot: BodySpot; durationMs: number } | null {
    const made =
      this.current && this.since !== null
        ? { ...this.current, durationMs: signalDuration(Date.now() - this.since) }
        : this.current && tapMs !== null
          ? { ...this.current, durationMs: tapMs }
          : null;
    this.cancel();
    return made;
  }
  /** Drop the signal without making it. */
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
 * - fold: No quiero, else Son buenas (while declaring), else the fold;
 * - call: Quiero, else Accept apology, else the viewer's real tally (while declaring);
 * - raise: the next truco level (Truco, Retruco, Vale cuatro);
 * - replies: Claim and Challenge, there only while they can be made;
 * - extras: the rarer moves (the interactive mode's, a truco level past the next one, which
 *   skips the chain (irregular, 12.3: the rivals may object), the deck when the fold slot holds
 *   an answer): behind an arrow in the interactive mode, in the row below in strict.
 */
export interface PanelSlots {
  /** The envido row holds the flor's calls. */
  flor: boolean;
  envido: [GameAction | null, GameAction | null, GameAction | null];
  fold: GameAction | null;
  call: GameAction | null;
  raise: GameAction | null;
  replies: GameAction[];
  extras: GameAction[];
  /** Numbers to declare besides the real tally (a bluff, open to claim, 11.8). */
  numbers: GameAction[];
}

const EXTRA_ORDER = [
  "retruco",
  "vale_cuatro",
  "fold",
  "team_fold",
  "son_buenas",
  "apologize",
  "show",
  "cover",
] as const;
/** What answers something that just happened: its time passes, so it's never tucked away. */
const REPLIES = ["claim", "challenge"] as const;

const FLOR_ROW = ["flor", "contraflor", "contraflor_al_resto"] as const;

export function panelSlots(
  actions: readonly GameAction[],
  tally: number | null,
  florPending = false,
): PanelSlots {
  const of = (kind: string) => actions.find((a) => a.kind === kind) ?? null;
  const declarations = actions.filter((a) => a.kind === "declare");
  const real = declarations.find((d) => d.number === tally) ?? null;
  const fold = of("no_quiero") ?? of("son_buenas") ?? of("fold") ?? of("team_fold");
  const call = of("quiero") ?? of("accept_apology") ?? real;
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
    replies: REPLIES.map(of).filter((a): a is GameAction => a !== null),
    extras: EXTRA_ORDER.map(of).filter((a): a is GameAction => a !== null && !shown.has(a)),
    numbers: declarations.filter((d) => d !== real),
  };
}

const sameCard = (a: CardModel, b: CardModel) => a.number === b.number && a.suit === b.suit;

/**
 * The hand as dealt this hand, so each card keeps its key (card1, card2, card3) after others
 * are played: with S D F on cards 1 2 3, playing the second leaves S and F on the other two.
 * `dealt` is the last answer for this hand ([] on a new one); a card that wasn't in it (a new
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

/** How long a signal lasts: the time it was held, within what the server takes. */
export function signalDuration(ms: number): number {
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
