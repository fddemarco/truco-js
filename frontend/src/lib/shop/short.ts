/**
 * What a tap on a price does when there are too few matchsticks: it opens the offer of Ignitro full
 * (FullOffer), where it is sold and the player hasn't got it. Elsewhere that button stays dimmed
 * (docs/ui-decisions/2027-01-02-too-few-matchsticks-open-the-full-games-offer.md).
 */
import { flags } from "$lib/flags";
import { openSheet } from "$lib/setup/sheets";
import { countOffer, OFFER } from "./offer";
import { hasFull, purse } from "./purse.svelte";
import { askPrices } from "./till.svelte";

export const canOffer = (): boolean => flags.shop && flags.payments && !hasFull();

/** The player asked for the offer, so it waits its week to open by itself. */
export function openOffer(): void {
  void askPrices();
  countOffer();
  openSheet(OFFER);
}

export const isShort = (price: number): boolean => price > purse.matchsticks;

/** Whether the button with this price is dimmed: it can neither be paid nor open the offer. */
export const isDimmed = (price: number): boolean => isShort(price) && !canOffer();

/** Open the offer if they are short of this price. False if there is nothing to offer, or no need. */
export function offeredFor(price: number): boolean {
  if (!isShort(price) || !canOffer()) return false;
  openOffer();
  return true;
}
