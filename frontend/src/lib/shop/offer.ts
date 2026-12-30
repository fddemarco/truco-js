/**
 * When the app offers Ignitro completo by itself, as it opens: a few times in a lifetime, far from
 * each other, and never to someone who has just arrived
 * (docs/ui-decisions/2026-12-30-the-full-game-is-offered-as-the-app-opens.md).
 */
import { dayOf } from "./share";

/** The sheet it opens as ($lib/setup/sheets). */
export const OFFER = "full-offer";
/** The first is on this day of playing: by then they know whether they like the game. */
export const FIRST_ON = 3;
/** How many days pass before each of the others. After the last there are no more. */
export const GAPS = [14, 30] as const;

const KEY = "shop.offer";
interface Kept {
  /** Different days on which the app was opened, and the last of them. */
  days: number;
  last: string;
  /** How many times it was offered, and the last day. */
  times: number;
  on: string;
}

function kept(): Kept {
  const none: Kept = { days: 0, last: "", times: 0, on: "" };
  try {
    return { ...none, ...Object(JSON.parse(localStorage.getItem(KEY) ?? "{}")) };
  } catch {
    return none;
  }
}
/** False when it can't be kept: then it isn't offered, or it would be each time. */
function keep(changes: Partial<Kept>): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...changes }));
    return true;
  } catch {
    return false;
  }
}

/** The app was opened. */
export function countDay(now = new Date()): void {
  const { days, last } = kept();
  if (last !== dayOf(now)) keep({ days: days + 1, last: dayOf(now) });
}

/** Whether it is time to offer it. */
export function isDue(now = new Date()): boolean {
  const { days, times, on } = kept();
  if (times === 0) return days >= FIRST_ON;
  const gap = GAPS[times - 1];
  if (gap === undefined) return false;
  return dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - gap)) >= on;
}

/** It is being offered. False if that couldn't be kept. */
export const countOffer = (now = new Date()): boolean =>
  keep({ times: kept().times + 1, on: dayOf(now) });
