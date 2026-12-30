/**
 * Buying with money. Who takes it is a `Cashier`: Google Play in the app (google.ts), or a pretend
 * one in a developer build (pretend.ts), which charges nobody.
 *
 * Google Play is what knows who bought what, not this phone: it is asked each time the app opens,
 * and its answer replaces what was kept. Not answering changes nothing, so nobody loses what they
 * bought for being offline.
 */
import { DEVELOPER, IN_APP } from "$lib/flags";
import { log } from "$lib/log";
import { ITEMS, type Item } from "./items";
import { addPaid, setPaid, use } from "./purse.svelte";

export interface Cashier {
  /** Each product's price as the player pays it, in their currency; those it doesn't sell are left out. */
  prices(products: string[]): Promise<Record<string, string>>;
  /** `pending`: they will pay later, in cash; the item comes then. */
  buy(product: string): Promise<"bought" | "pending" | "cancelled">;
  /** What they have bought and what they still have to pay. Throws when it can't be known. */
  owned(): Promise<{ bought: string[]; pending: string[] }>;
}

class Till {
  prices = $state.raw<Record<string, string>>({});
  /** Products bought and not paid yet. */
  pending = $state.raw<string[]>([]);
  busy = $state(false);
}
export const till = new Till();

let cashier: Promise<Cashier> | null = null;
const theCashier = () =>
  (cashier ??=
    IN_APP && !DEVELOPER
      ? import("./google").then((m) => m.google)
      : import("./pretend").then((m) => m.pretend));

/** What is sold for money. */
export const products = (): string[] => [...new Set(ITEMS.flatMap((item) => item.product ?? []))];

/** Ask what is owned. False when nobody answered. */
export async function restore(): Promise<boolean> {
  try {
    const { bought, pending } = await (await theCashier()).owned();
    setPaid(bought);
    till.pending = pending;
    return true;
  } catch (error) {
    log.warn("shop.restore_failed", { error: String(error) });
    return false;
  }
}

/** Once, as the app opens; and what was paid in the meantime arrives as the player comes back.
 * False when nobody answered. */
export async function openTill(): Promise<boolean> {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !till.busy) void restore();
  });
  return restore();
}

/** The prices, for the shop's page: without them nothing is sold for money. */
export async function askPrices(): Promise<void> {
  const sold = products();
  if (!sold.length) return;
  try {
    till.prices = await (await theCashier()).prices(sold);
  } catch (error) {
    log.warn("shop.prices_failed", { error: String(error) });
  }
}

/** Buy a product with money, and put on what it was bought for, if it was for one thing. */
export async function pay(
  product: string,
  wanted?: Item,
): Promise<"bought" | "pending" | "cancelled" | "failed"> {
  if (till.busy) return "cancelled";
  till.busy = true;
  try {
    const outcome = await (await theCashier()).buy(product);
    if (outcome === "bought") {
      addPaid(product);
      if (wanted) use(wanted);
    }
    if (outcome === "pending") till.pending = [...till.pending, product];
    log.info("shop.paid", { product, outcome });
    return outcome;
  } catch (error) {
    log.warn("shop.pay_failed", { product, error: String(error) });
    return "failed";
  } finally {
    till.busy = false;
  }
}
