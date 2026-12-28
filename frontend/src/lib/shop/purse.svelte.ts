/**
 * The player's fósforos and what they have from the shop, on this device
 * (docs/adr/2026-12-24-the-purse-stays-on-the-phone.md), sealed against edits by hand (seal.ts).
 * Storage can be missing or blocked: the purse then lives for the session.
 */
import {
  itemOf,
  itemOfPet,
  ITEMS,
  placeOf,
  type BackItem,
  type CoatItem,
  type Item,
} from "./items";
import { mascotOf, type Mascot, type Pet } from "$lib/mascots/visits";
import { DEVELOPER, flags } from "$lib/flags";
import { profile, updateProfile } from "$lib/profile.svelte";
import { sealed, unsealed } from "./seal";

/** What a first visit finds in the purse: enough for a first card back. */
export const WELCOME = 200;
/** The games paid that are remembered, so that opening a finished one again pays nothing. */
const REMEMBERED = 100;

export interface Purse {
  fosforos: number;
  /** Bought with fósforos: items' ids. */
  bought: string[];
  /** Bought with money: Google Play's products, as it last said. */
  paid: string[];
  /** What is in use in each place (`placeOf`): items' ids. */
  using: Record<string, string>;
  /** What each finished game paid, the newest last. */
  games: [id: string, fosforos: number][];
  /** The last day each game was won (`2026-12-24`). */
  won: Record<string, string>;
  /** What is given only once in a lifetime, and was. */
  gifts: string[];
  /** What sharing the game already paid (share.ts): how many of the first times, and how many in
   * the last week it did, which goes by its Monday. */
  shared: { first: number; week: string; times: number };
}

const KEY = "purse";
const fresh = (): Purse => ({
  fosforos: WELCOME,
  bought: [],
  paid: [],
  using: {},
  games: [],
  won: {},
  gifts: [],
  shared: { first: 0, week: "", times: 0 },
});

const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v) => typeof v === "string") : [];
const textsBy = (value: unknown): Record<string, string> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === "string"))
    : {};
const amount = (value: unknown): value is number =>
  Number.isSafeInteger(value) && Number(value) >= 0;

/**
 * A purse from its text. What can't be read is left out, and the rest is kept: an item this version
 * doesn't know may be a newer one's.
 */
export function parsePurse(raw: string | null): Purse {
  let data: Partial<Record<keyof Purse, unknown>> | null = null;
  try {
    data = JSON.parse(raw ?? "null");
  } catch {
    // not ours
  }
  if (!data || typeof data !== "object") return fresh();
  const { first, week, times } = Object(data.shared) as Record<string, unknown>;
  return {
    fosforos: amount(data.fosforos) ? data.fosforos : WELCOME,
    bought: texts(data.bought),
    paid: texts(data.paid),
    using: textsBy(data.using),
    games: Array.isArray(data.games)
      ? data.games.filter((g) => Array.isArray(g) && typeof g[0] === "string" && amount(g[1]))
      : [],
    won: textsBy(data.won),
    gifts: texts(data.gifts),
    shared: {
      first: amount(first) ? first : 0,
      ...(typeof week === "string" && amount(times) ? { week, times } : { week: "", times: 0 }),
    },
  };
}

/**
 * The purse as it was stored. One whose seal is broken starts again. One with no seal is from
 * before there were any: only the developer build has those, and it takes them as they are.
 */
export function openPurse(raw: string | null, developer = DEVELOPER): Purse {
  return parsePurse(developer && raw?.startsWith("{") ? raw : unsealed(raw ?? ""));
}

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const purse = $state<Purse>(openPurse(stored()));

function save(changes: Partial<Purse>): void {
  Object.assign(purse, changes);
  try {
    localStorage.setItem(KEY, sealed(JSON.stringify(purse)));
  } catch {
    // not kept; fine for this session
  }
}

/** Whether a pet's coat can't be had yet, because the player hasn't got the pet. */
export const lacksPet = (item: Item): boolean => item.kind === "coat" && !has(itemOfPet(item.of));

export const has = (item: Item): boolean =>
  !lacksPet(item) &&
  (item.price === 0 ||
    purse.bought.includes(item.id) ||
    (!!item.product && purse.paid.includes(item.product)));

/** What is in use in a place: the player's choice while they have it, else what everyone has. */
function usedIn(place: string): Item | undefined {
  const chosen = itemOf(purse.using[place] ?? "");
  if (chosen && placeOf(chosen) === place && has(chosen)) return chosen;
  return ITEMS.find((item) => item.price === 0 && placeOf(item) === place);
}
/** A skin is the avatar itself, which the profile keeps. */
export const isUsed = (item: Item): boolean =>
  item.kind === "skin"
    ? profile.character === item.character
    : has(item) && usedIn(placeOf(item)) === item;

/** Put it on. A coat brings its pet home too, in the pet's own time, or nobody would see it. */
export function use(item: Item): void {
  if (!has(item)) return;
  if (item.kind === "skin") return updateProfile({ character: item.character });
  const using = { ...purse.using, [placeOf(item)]: item.id };
  const wearer = item.kind === "coat" ? itemOfPet(item.of) : null;
  if (wearer) using[placeOf(wearer)] = wearer.id;
  save({ using });
}

/** Buy it with fósforos, and use it. False when there aren't enough, or it is for a pet they lack. */
export function buy(item: Item): boolean {
  if (has(item)) return true;
  if (lacksPet(item) || purse.fosforos < item.price) return false;
  save({ fosforos: purse.fosforos - item.price, bought: [...purse.bought, item.id] });
  use(item);
  return true;
}

/** Pay with fósforos for something that isn't kept. False when there aren't enough. */
export function spend(fosforos: number): boolean {
  if (purse.fosforos < fosforos) return false;
  save({ fosforos: purse.fosforos - fosforos });
  return true;
}

/** What a finished game pays; once. */
export function earn(game: string, id: string, fosforos: number, wonOn?: string): void {
  if (earnedIn(id) !== null) return;
  save({
    fosforos: purse.fosforos + fosforos,
    games: [...purse.games, [id, fosforos] as [string, number]].slice(-REMEMBERED),
    won: wonOn ? { ...purse.won, [game]: wonOn } : purse.won,
  });
}
/** What this game paid; null if it hasn't. */
export const earnedIn = (id: string): number | null =>
  purse.games.find(([game]) => game === id)?.[1] ?? null;

/** Fósforos given once ever, whatever they are for. False if they had been given. */
export function gift(id: string, fosforos: number): boolean {
  if (purse.gifts.includes(id)) return false;
  save({ fosforos: purse.fosforos + fosforos, gifts: [...purse.gifts, id] });
  return true;
}

/** Pay for sharing the game, and keep what it has paid (share.ts). */
export const earnShared = (fosforos: number, shared: Purse["shared"]): void =>
  save({ fosforos: purse.fosforos + fosforos, shared });

/** What Google Play says was bought with money: all of it, so a refund takes its item back. */
export const setPaid = (products: string[]): void => save({ paid: products });
export const addPaid = (product: string): void => save({ paid: [...purse.paid, product] });

/** For /dev. */
export const addFosforos = (n: number): void => save({ fosforos: purse.fosforos + n });
export const emptyPurse = (): void => save(fresh());

/* ---------- What is in use, for whoever draws it ---------- */

export const usedBack = (): BackItem | null => {
  const item = flags.shop ? usedIn("back") : undefined;
  return item?.kind === "back" && item.price > 0 ? item : null;
};
/**
 * The pet that lives on the home screen at this time of day; null where there is no shop to choose
 * one. Nocturna, the one everybody has, is there by day too until they put on a pet of the day.
 */
export const usedPet = (night: boolean): Pet | null => {
  if (!flags.shop) return null;
  const item = usedIn(night ? "pet:night" : "pet:day") ?? usedIn("pet:night");
  return item?.kind === "pet" ? item.pet : null;
};
/** Who visits a table: Nocturna by night and Pochoclo by day, if he isn't still in the shop. */
export const visitorAt = (night: boolean): Mascot => {
  const who = mascotOf(night);
  return flags.shop && !has(itemOfPet(who)) ? "cat" : who;
};
export const usedCoat = (of: Pet): CoatItem["coat"] => {
  const item = flags.shop ? usedIn(`coat:${of}`) : undefined;
  return item?.kind === "coat" ? item.coat : null;
};
