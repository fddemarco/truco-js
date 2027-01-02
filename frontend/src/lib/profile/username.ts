/**
 * The player's username. Choosing it is free, and each change after that costs more matchsticks than
 * the one before (docs/adr/2026-12-28-changing-the-username-costs-matchsticks.md).
 */
import { flags } from "$lib/flags";
import { type Character } from "$lib/avatar/avatar";
import { CHARACTER_NAMES } from "$lib/avatar/names";
import { log } from "$lib/log";
import { profile, updateProfile, USERNAME_MAX } from "$lib/profile.svelte";
import { spend } from "$lib/shop/purse.svelte";

/** The first change, and what each one adds to the next. */
export const RENAME = 1000;

/** What the next change costs. Without the shop there are no matchsticks, and it is free. */
export const renamePrice = (after = 0): number =>
  flags.shop ? RENAME * (profile.renames + 1 + after) : 0;

/** What taking a username costs now: the first one is free. */
export const usernamePrice = (): number => (profile.name ? renamePrice() : 0);

/** What the player is called at a table. Nobody is asked for a username until they set up a table of
 * their own, so until then it is the name of who they play as. */
export const nameAs = (character: Character): string => profile.name || CHARACTER_NAMES[character];

/** A name as it is kept: without spaces around it, and one between words. */
export const tidy = (name: string): string =>
  name.trim().replace(/\s+/g, " ").slice(0, USERNAME_MAX).trim();

/** Pay for another name and take it. False if it is the same, or it couldn't be paid. */
export async function rename(to: string): Promise<boolean> {
  const name = tidy(to);
  const price = usernamePrice();
  if (!name || name === profile.name || !(await spend("rename", price))) return false;
  updateProfile({ name, renames: profile.renames + (price ? 1 : 0) });
  log.info("profile.renamed", { price });
  return true;
}
