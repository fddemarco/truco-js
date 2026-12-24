/** Google Play takes the money (docs/adr/2026-12-24-money-buys-only-permanent-things.md). */
import { NativePurchases, PURCHASE_TYPE } from "@capgo/native-purchases";
import type { Cashier } from "./till.svelte";

const productType = PURCHASE_TYPE.INAPP;
const PURCHASED = "1";
const PENDING = "2";
const codeOf = (error: unknown) => (error as { code?: string } | null)?.code;

export const google: Cashier = {
  async prices(products) {
    const found = await NativePurchases.getProducts({ productIdentifiers: products, productType });
    return Object.fromEntries(found.products.map((p) => [p.identifier, p.priceString]));
  },

  async buy(product) {
    try {
      const { purchaseState } = await NativePurchases.purchaseProduct({
        productIdentifier: product,
        productType,
      });
      return purchaseState === PENDING ? "pending" : "bought";
    } catch (error) {
      const code = codeOf(error);
      if (code === "USER_CANCELED") return "cancelled";
      if (code === "PURCHASE_PENDING") return "pending";
      if (code === "ITEM_ALREADY_OWNED") return "bought";
      throw error;
    }
  },

  async owned() {
    const { purchases } = await NativePurchases.getPurchases({ productType });
    const bought = purchases.filter((p) => p.purchaseState === PURCHASED);
    // Google gives the money back after three days for what the app never acknowledged: one paid in
    // cash, or whose app was closed before it could.
    for (const { isAcknowledged, purchaseToken } of bought)
      if (isAcknowledged === false && purchaseToken)
        await NativePurchases.acknowledgePurchase({ purchaseToken }).catch(() => {}); // next time
    return {
      bought: bought.map((p) => p.productIdentifier),
      pending: purchases.filter((p) => p.purchaseState === PENDING).map((p) => p.productIdentifier),
    };
  },
};
