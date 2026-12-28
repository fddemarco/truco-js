/**
 * The player's username. Choosing it is free, and each change after that costs more fósforos than
 * the one before (docs/adr/2026-12-28-changing-the-username-costs-fosforos.md).
 */
import { flags } from "$lib/flags";
import { log } from "$lib/log";
import { profile, updateProfile, USERNAME_MAX } from "$lib/profile.svelte";
import { spend } from "$lib/shop/purse.svelte";

/** The first change, and what each one adds to the next. */
export const RENAME = 1000;

/** What the next change costs. Without the shop there are no fósforos, and it is free. */
export const renamePrice = (after = 0): number =>
  flags.shop ? RENAME * (profile.renames + 1 + after) : 0;

/** A name as it is kept: without spaces around it, and one between words. */
export const tidy = (name: string): string =>
  name.trim().replace(/\s+/g, " ").slice(0, USERNAME_MAX).trim();

/** Pay for another name and take it. False if it is the same, or there aren't enough fósforos. */
export function rename(to: string): boolean {
  const name = tidy(to);
  const price = renamePrice();
  if (!name || name === profile.name || !spend(price)) return false;
  updateProfile({ name, renames: profile.renames + (price ? 1 : 0) });
  log.info("profile.renamed", { price });
  return true;
}
