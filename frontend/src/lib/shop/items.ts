/**
 * What the shop has. Each thing is a file in `items/` that registers itself, so nothing lists
 * them (docs/adr/2026-12-24-money-buys-only-permanent-things.md). A price of 0 is what every
 * player has from the start: it is there to go back to.
 */
import { i18n, type Locale } from "$lib/i18n.svelte";
import type { Coat } from "$lib/mascots/coats";
import type { Pet } from "$lib/mascots/visits";

interface Thing {
  /** Kept in the player's purse: it never changes, and is never used again for another thing. */
  id: string;
  /** Its place among its kind, the lowest first. Leave gaps. */
  order: number;
  name: Record<Locale, string>;
  /** In fósforos. */
  price: number;
  /** Its product in Google Play, if it is also sold for money (docs/android.md). */
  product?: string;
}
/** The back of the Spanish deck. */
export interface BackItem extends Thing {
  kind: "back";
  src: string;
}
/** Who lives on the home screen; null: Nocturna by night and Pochoclo by day. */
export interface PetItem extends Thing {
  kind: "pet";
  pet: Pet | null;
  /** The time of day that is its own. */
  by?: "day" | "night";
}
/** What one of them wears; null: its own fur. */
export interface CoatItem extends Thing {
  kind: "coat";
  of: Pet;
  coat: Coat | null;
}
export type Item = BackItem | PetItem | CoatItem;
export type Kind = Item["kind"];

/** The shop's shelves, in order; their names are `shop.<kind>`. */
export const KINDS = ["back", "pet", "coat"] as const satisfies Kind[];

export const ITEMS: readonly Item[] = Object.values(
  import.meta.glob<Item>("./items/*.ts", { eager: true, import: "default" }),
).sort((a, b) => a.order - b.order);

const byId = new Map(ITEMS.map((item) => [item.id, item]));
export const itemOf = (id: string): Item | undefined => byId.get(id);

/** What it takes the place of when it is used: one back, one pet, and a coat for each pet. */
export const placeOf = (item: Item): string =>
  item.kind === "coat" ? `coat:${item.of}` : item.kind;

export const nameOf = (item: Item): string => item.name[i18n.locale];
