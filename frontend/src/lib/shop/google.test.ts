// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { google } from "./google";

const play = vi.hoisted(() => ({
  getProducts: vi.fn(),
  purchaseProduct: vi.fn(),
  getPurchases: vi.fn(),
  acknowledgePurchase: vi.fn(),
}));
vi.mock("@capgo/native-purchases", () => ({
  NativePurchases: play,
  PURCHASE_TYPE: { INAPP: "inapp" },
}));

beforeEach(() => vi.resetAllMocks());

describe("Google Play", () => {
  it("says how a purchase went", async () => {
    play.purchaseProduct.mockResolvedValueOnce({ purchaseState: "1" });
    expect(await google.buy("pet")).toBe("bought");
    for (const [code, outcome] of [
      ["USER_CANCELED", "cancelled"],
      ["PURCHASE_PENDING", "pending"],
      ["ITEM_ALREADY_OWNED", "bought"],
    ]) {
      play.purchaseProduct.mockRejectedValueOnce({ code });
      expect(await google.buy("pet")).toBe(outcome);
    }
    play.purchaseProduct.mockRejectedValueOnce({ code: "BILLING_UNAVAILABLE" });
    await expect(google.buy("pet")).rejects.toBeTruthy();
  });

  it("tells what is paid from what isn't yet, and acknowledges what never was", async () => {
    play.getPurchases.mockResolvedValue({
      purchases: [
        { productIdentifier: "a", purchaseState: "1", isAcknowledged: true, purchaseToken: "ta" },
        { productIdentifier: "b", purchaseState: "1", isAcknowledged: false, purchaseToken: "tb" },
        { productIdentifier: "c", purchaseState: "2", isAcknowledged: false, purchaseToken: "tc" },
      ],
    });
    play.acknowledgePurchase.mockRejectedValue(new Error("offline"));
    expect(await google.owned()).toEqual({ bought: ["a", "b"], pending: ["c"] });
    expect(play.acknowledgePurchase.mock.calls).toEqual([[{ purchaseToken: "tb" }]]);
  });

  it("doesn't take a failed question for an empty answer", async () => {
    play.getPurchases.mockRejectedValue({ code: "QUERY_PURCHASES_FAILED" });
    await expect(google.owned()).rejects.toBeTruthy();
  });
});
