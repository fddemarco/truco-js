/**
 * The player's fósforos and what they have from the shop, on this device
 * (docs/adr/2026-12-24-the-purse-stays-on-the-phone.md), sealed against edits by hand (seal.ts).
 * While they are signed in it is a copy of their account's instead, and the phone's own waits for
 * the sign-out ($lib/account/account.svelte).
 * Storage can be missing or blocked: the purse then lives for the session.
 */
import { readToken } from "$lib/account/token";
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

export interface Purse {
  fosforos: number;
  /** Bought with fósforos: items' ids. */
  bought: string[];
  /** Bought with money: Google Play's products, as it last said. */
  paid: string[];
  /** What is in use in each place (`placeOf`): items' ids. */
  using: Record<string, string>;
  /** What is given only once in a lifetime, and was. */
  gifts: string[];
  /** What sharing the game already paid (share.ts): how many of the first times, and how many in
   * the last week it did, which goes by its Monday. */
  shared: { first: number; week: string; times: number };
}

const OWN = "purse";
const COPY = "purse.account";
/** Where the one in sight is kept. */
let key = readToken() ? COPY : OWN;
const fresh = (): Purse => ({
  fosforos: WELCOME,
  bought: [],
  paid: [],
  using: {},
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
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export const purse = $state<Purse>(openPurse(stored()));

function save(changes: Partial<Purse>): void {
  Object.assign(purse, changes);
  try {
    localStorage.setItem(key, sealed(JSON.stringify(purse)));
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

/* ---------- Spending and winning: with an account, the server does the sums ---------- */

export interface Payment {
  /** A thing of the shop's, or what isn't kept: a wait skipped, another username. */
  kind: "item" | "wait" | "rename";
  /** The thing's id. */
  what?: string;
  fosforos: number;
}
export interface Keeper {
  /** Take them from the account, and copy here what is left. False if it couldn't be. */
  pay(payment: Payment): Promise<boolean>;
  /** There are new gifts to tell it of. */
  won(): void;
}
let keeper: Keeper | null = null;
export const keepWith = (whose: Keeper | null): void => void (keeper = whose);

async function pay(payment: Payment): Promise<boolean> {
  const { what, fosforos } = payment;
  if (purse.fosforos < fosforos) return false;
  // A copy of an account is never spent from without asking.
  if (key === COPY) return !!keeper && keeper.pay(payment);
  save({
    fosforos: purse.fosforos - fosforos,
    bought: what ? [...purse.bought, what] : purse.bought,
  });
  return true;
}

/** Buy it with fósforos, and use it. False when there aren't enough, it is for a pet they lack, or
 * their account couldn't be asked. */
export async function buy(item: Item): Promise<boolean> {
  if (has(item)) return true;
  if (lacksPet(item) || !(await pay({ kind: "item", what: item.id, fosforos: item.price })))
    return false;
  use(item);
  return true;
}

/** Pay with fósforos for something that isn't kept. False when there aren't enough, or their
 * account couldn't be asked. */
export const spend = async (kind: "wait" | "rename", fosforos: number): Promise<boolean> =>
  fosforos === 0 || pay({ kind, fosforos });

/** Fósforos given once ever, each for what its id says. What had been given already isn't again. */
export function giveGifts(gifts: readonly (readonly [id: string, fosforos: number])[]): void {
  const due = gifts.filter(([id]) => !purse.gifts.includes(id));
  if (!due.length) return;
  save({
    fosforos: due.reduce((sum, [, fosforos]) => sum + fosforos, purse.fosforos),
    gifts: [...purse.gifts, ...due.map(([id]) => id)],
  });
  keeper?.won();
}
/** The same for one. False if it had been given. */
export function gift(id: string, fosforos: number): boolean {
  if (purse.gifts.includes(id)) return false;
  giveGifts([[id, fosforos]]);
  return true;
}

/** Pay for sharing the game, and keep what it has paid (share.ts). */
export const earnShared = (fosforos: number, shared: Purse["shared"]): void =>
  save({ fosforos: purse.fosforos + fosforos, shared });

/** What Google Play says was bought with money: all of it, so a refund takes its item back. */
export const setPaid = (products: string[]): void => save({ paid: products });
export const addPaid = (product: string): void => save({ paid: [...purse.paid, product] });

interface Kept {
  fosforos: number;
  items: string[];
  gifts: string[];
}
/** What the account has now. A gift it hasn't been told of yet stays, to be told. */
export const copyAccount = ({ fosforos, items, gifts }: Kept): void =>
  save({ fosforos, bought: items, gifts: [...new Set([...purse.gifts, ...gifts])] });

/** Signed in: a copy of the account takes the place of the phone's own purse, whose fósforos and
 * things are gone if the account took them (`imported`). What is in use here stays in use. */
export function openAccount(kept: Kept, imported: boolean): void {
  if (imported) save({ fosforos: 0, bought: [] });
  key = COPY;
  copyAccount(kept);
}
/** Signed out: the phone's own comes back. */
export function closeAccount(): void {
  try {
    localStorage.removeItem(COPY);
  } catch {
    // nothing was kept
  }
  key = OWN;
  Object.assign(purse, openPurse(stored()));
}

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
