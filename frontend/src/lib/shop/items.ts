/**
 * What the shop has. Each thing is a file in `items/` that registers itself, so nothing lists
 * them (docs/adr/2026-12-24-money-buys-only-permanent-things.md). A price of 0 is what every
 * player has from the start: it is there to go back to.
 */
import { i18n, type Locale } from "$lib/i18n.svelte";
import { SKIN_CHARACTERS, SKIN_PRICE, SKINS, type SkinCharacter } from "$lib/avatar/skins";
import type { Coat } from "$lib/mascots/coats";
import type { Pet } from "$lib/mascots/visits";
import { FULL } from "./products";

interface Thing {
  /** Kept in the player's purse: it never changes, and is never used again for another thing. */
  id: string;
  /** Its place among its kind, the lowest first. Leave gaps. */
  order: number;
  name: Record<Locale, string>;
  /** In matchsticks; null: it only comes with its `product`. */
  price: number | null;
  /** The product in Google Play that brings it (products.ts, docs/android.md). Several things can come
   * with the same one. Ignitro full brings all that matchsticks buy without being named here. */
  product?: string;
}
/** The back of the Spanish deck. */
export interface BackItem extends Thing {
  kind: "back";
  src: string;
}
/** Who lives on the home screen: one by day and one by night, each pet in its own time. */
export interface PetItem extends Thing {
  kind: "pet";
  pet: Pet;
  by: "day" | "night";
}
/** What one of them wears, for whoever has that pet; null: its own fur. */
export interface CoatItem extends Thing {
  kind: "coat";
  of: Pet;
  coat: Coat | null;
}
/** What an avatar wears. They are all in `$lib/avatar/skins`, and sold in the player's profile. */
export interface SkinItem extends Thing {
  kind: "skin";
  price: number;
  character: SkinCharacter;
}
export type Item = BackItem | PetItem | CoatItem | SkinItem;
export type Kind = Item["kind"];

const SKIN_ITEMS = SKIN_CHARACTERS.map((character, order): SkinItem => ({
  kind: "skin",
  id: `skin-${character}`,
  order,
  name: SKINS[character],
  price: SKIN_PRICE,
  character,
}));

export const ITEMS: readonly Item[] = [
  ...Object.values(import.meta.glob<Item>("./items/*.ts", { eager: true, import: "default" })).sort(
    (a, b) => a.order - b.order,
  ),
  ...SKIN_ITEMS,
];

const byId = new Map(ITEMS.map((item) => [item.id, item]));
export const itemOf = (id: string): Item | undefined => byId.get(id);

/** What it takes the place of when it is used: one back, a pet by day and one by night, a coat for
 * each pet, and one skin, which is the avatar in use. */
export const placeOf = (item: Item): string =>
  item.kind === "coat" ? `coat:${item.of}` : item.kind === "pet" ? `pet:${item.by}` : item.kind;

const kept = <K extends Kind>(kind: K) =>
  ITEMS.filter((item): item is Extract<Item, { kind: K }> => item.kind === kind);
const PETS = kept("pet");
/** The item that is this skin. */
export const itemOfSkin = (character: SkinCharacter): SkinItem =>
  SKIN_ITEMS.find((item) => item.character === character)!;
/** The item that is this pet. */
export const itemOfPet = (pet: Pet): PetItem => PETS.find((item) => item.pet === pet)!;

export interface Shelf {
  id: string;
  items: Item[];
  /** Whose coats they are. */
  of?: PetItem;
}
/** The shop's shelves, in order (the skins are in the profile): the backs, the pets of the night and of the day, and the coats of each pet that has any. */
export const SHELVES: readonly Shelf[] = [
  { id: "back", items: kept("back") },
  { id: "pet-night", items: PETS.filter((item) => item.by === "night") },
  { id: "pet-day", items: PETS.filter((item) => item.by === "day") },
  ...PETS.map((of) => ({
    id: `coat-${of.pet}`,
    items: kept("coat").filter((item) => item.of === of.pet),
    of,
  })).filter((shelf) => shelf.items.length > 0),
];

/** Whether a product brings it: Ignitro full does with everything that matchsticks buy, too. */
export const brings = (product: string, item: Item): boolean =>
  item.product === product || (product === FULL && !!item.price);

export const nameOf = (item: Item): string => item.name[i18n.locale];
