/**
 * A cashier that charges nobody, for a developer build: /dev says how the next purchase goes, and
 * empties what was bought. Only this browser knows of it.
 */
import type { Cashier } from "./till.svelte";

const KEY = "pretend-purchases";
export const OUTCOMES = ["bought", "pending", "cancelled", "failed"] as const;
type Outcome = (typeof OUTCOMES)[number];

interface Kept {
  next: Outcome;
  bought: string[];
  pending: string[];
}
function kept(): Kept {
  const none: Kept = { next: "bought", bought: [], pending: [] };
  try {
    return { ...none, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return none;
  }
}
const keep = (changes: Partial<Kept>) =>
  localStorage.setItem(KEY, JSON.stringify({ ...kept(), ...changes }));

export const nextOutcome = (): Outcome => kept().next;
export const setNextOutcome = (next: Outcome): void => keep({ next });
/** As if the pending ones had been paid in cash. */
export const settlePending = (): void =>
  keep({ bought: [...kept().bought, ...kept().pending], pending: [] });
/** As if Google had given all the money back. */
export const refundAll = (): void => keep({ bought: [], pending: [] });

export const pretend: Cashier = {
  prices: async (products) => Object.fromEntries(products.map((p) => [p, "US$ 0,00 (prueba)"])),
  buy: async (product) => {
    const { next, bought, pending } = kept();
    if (next === "failed") throw new Error("pretend failure");
    if (next === "bought") keep({ bought: [...bought, product] });
    if (next === "pending") keep({ pending: [...pending, product] });
    return next;
  },
  owned: async () => ({ bought: kept().bought, pending: kept().pending }),
};
