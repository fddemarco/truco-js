/**
 * Which packs the player has added, and the matchsticks for the first one: once ever, whichever the
 * pack and the app. WhatsApp says what it has. Telegram doesn't, so opening its link is enough.
 */
import { flags } from "$lib/flags";
import { log } from "$lib/log";
import { gift, purse } from "$lib/shop/purse.svelte";
import type { Pack } from "./packs";
import { hasWhatsApp, theWhatsApp } from "./whatsapp";

export const GIFT = 500;
export const GIFT_ID = "stickers";

class Album {
  /** The packs that WhatsApp has. */
  added = $state.raw<string[]>([]);
  busy = $state(false);
}
export const album = new Album();

/** Whether the gift is still to come. */
export const giftWaits = (): boolean => flags.shop && !purse.gifts.includes(GIFT_ID);
const giveGift = () => flags.shop && gift(GIFT_ID, GIFT);

/**
 * Ask WhatsApp what it has. It gives the gift too: Android may close the app while the player is
 * in WhatsApp, and then this is what finds out. True if it did.
 */
export async function lookAtWhatsApp(packs: Pack[]): Promise<boolean> {
  if (!hasWhatsApp) return false;
  try {
    album.added = await (await theWhatsApp()).added(packs.map((pack) => pack.id));
    return album.added.length > 0 && giveGift();
  } catch (error) {
    log.warn("stickers.look_failed", { error: String(error) });
    return false;
  }
}

export interface Answer {
  outcome: "added" | "cancelled" | "missing" | "failed";
  gifted: boolean;
}

export async function addToWhatsApp(pack: Pack): Promise<Answer> {
  if (album.busy) return { outcome: "cancelled", gifted: false };
  album.busy = true;
  try {
    const outcome = await (await theWhatsApp()).add(pack);
    log.info("stickers.whatsapp", { pack: pack.id, outcome });
    if (outcome !== "added") return { outcome, gifted: false };
    album.added = [...new Set([...album.added, pack.id])];
    return { outcome, gifted: giveGift() };
  } catch (error) {
    log.warn("stickers.whatsapp_failed", { pack: pack.id, error: String(error) });
    return { outcome: "failed", gifted: false };
  } finally {
    album.busy = false;
  }
}

/** The player follows the pack's link to Telegram. True if it gave the gift. */
export function openedTelegram(pack: Pack): boolean {
  log.info("stickers.telegram", { pack: pack.id });
  return giveGift();
}
