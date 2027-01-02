/**
 * Sharing the game pays matchsticks: a lot the first times, less each time, and then a little every week
 * (docs/adr/2026-12-27-sharing-pays-not-installing.md). Nobody can tell from here whether the link
 * was sent or anyone installed the app, so what pays is choosing where to send it.
 */
import { APP_NAME } from "$lib/app";
import { IN_APP } from "$lib/flags";
import { t } from "$lib/i18n.svelte";
import { log } from "$lib/log";
import { copyLink } from "$lib/table/invite";
import { earnShared, purse } from "./purse.svelte";

/** What a player's first times ever pay, whenever they are. */
export const FIRST = [500, 250, 100] as const;
/** What each time in a week pays, from the first Monday after those. */
export const WEEKLY = [100, 50, 25] as const;

/** The app in Google Play. What it says after `referrer` lets Play Console count these visits; it
 * is the same for everyone. */
export const LINK = `https://play.google.com/store/apps/details?id=app.ignitro&referrer=${encodeURIComponent(
  "utm_source=app&utm_medium=share",
)}`;

/** The day where the player is. */
export const dayOf = (now: Date): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, "0"))
    .join("-");

/** The Monday of a day's week, where the player is. */
export function weekOf(now: Date): string {
  const sinceMonday = (now.getDay() + 6) % 7;
  return dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - sinceMonday));
}

export interface Offer {
  prizes: readonly number[];
  /** How many of them were earned. */
  earned: number;
  /** Nothing more is paid until Monday, when these are. */
  over: boolean;
}

/** What sharing it pays now. */
export function offerAt(now = new Date()): Offer {
  const { first, week, times } = purse.shared;
  if (first < FIRST.length) return { prizes: FIRST, earned: first, over: false };
  const earned = week === weekOf(now) ? times : 0;
  const over = earned >= WEEKLY.length;
  return { prizes: WEEKLY, earned: over ? 0 : earned, over };
}

/** Pay for sharing it now. What it paid: 0 when there is nothing more until Monday. */
export function payShare(now = new Date()): number {
  const { prizes, earned, over } = offerAt(now);
  const matchsticks = over ? 0 : prizes[earned];
  if (matchsticks) {
    const week = weekOf(now);
    const isFirst = prizes === FIRST;
    earnShared(matchsticks, {
      first: isFirst ? earned + 1 : FIRST.length,
      week,
      // The first ones take up the week they end in.
      times: isFirst ? WEEKLY.length : earned + 1,
    });
  }
  log.info("shop.shared", { matchsticks });
  return matchsticks;
}

/** `closed`: they opened the menu and chose nothing. */
export type Outcome = "shared" | "copied" | "closed" | "failed";

/** Open the phone's own menu to send the link; where there is none, copy it. */
export async function shareGame(): Promise<Outcome> {
  const text = t("shop.share.text", { app: APP_NAME });
  try {
    if (IN_APP) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ text, url: LINK, dialogTitle: t("shop.share.send") });
    } else if (typeof navigator.share === "function") {
      await navigator.share({ text, url: LINK });
    } else return copyGame();
    return "shared";
  } catch (error) {
    const { name, message } = Object(error) as Partial<Error>;
    // The browser's way to say it, and the plugin's.
    if (name === "AbortError" || message === "Share canceled") return "closed";
    log.warn("shop.share_failed", { error: String(error) });
    return "failed";
  }
}

export const copyGame = async (): Promise<Outcome> =>
  (await copyLink(LINK)) ? "copied" : "failed";
