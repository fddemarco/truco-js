import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { itemOf } from "./items";
import { pretend, refundAll, setNextOutcome, settlePending } from "./pretend";
import { emptyPurse, has, isUsed } from "./purse.svelte";
import { askPrices, pay, restore, till } from "./till.svelte";

// Nothing is sold for money today: as if this pet were.
const pet = Object.assign(itemOf("pet-chick")!, { product: "pet_test" });

beforeEach(() => {
  emptyPurse();
  refundAll();
  setNextOutcome("bought");
  till.pending = [];
});
afterEach(() => {
  vi.restoreAllMocks();
  emptyPurse();
});

describe("buying with money", () => {
  it("gives the thing and puts it in use", async () => {
    expect(await pay(pet)).toBe("bought");
    expect([has(pet), isUsed(pet)]).toEqual([true, true]);
  });

  it("gives nothing when it is cancelled or fails", async () => {
    setNextOutcome("cancelled");
    expect(await pay(pet)).toBe("cancelled");
    setNextOutcome("failed");
    expect(await pay(pet)).toBe("failed");
    expect([has(pet), till.busy]).toEqual([false, false]);
  });

  it("waits for a payment in cash, and gives the thing once it arrives", async () => {
    setNextOutcome("pending");
    expect(await pay(pet)).toBe("pending");
    expect([has(pet), till.pending]).toEqual([false, [pet.product]]);
    settlePending();
    await restore();
    expect([has(pet), till.pending]).toEqual([true, []]);
  });

  it("only sells what has a product", async () => {
    await askPrices();
    expect(Object.keys(till.prices)).toEqual([pet.product]);
    expect(await pay(itemOf("back-ojos")!)).toBe("cancelled");
  });
});

describe("asking what was bought", () => {
  it("takes back what Google gave the money back for", async () => {
    await pay(pet);
    refundAll();
    expect(await restore()).toBe(true);
    expect(has(pet)).toBe(false);
  });

  it("changes nothing when nobody answers", async () => {
    await pay(pet);
    vi.spyOn(pretend, "owned").mockRejectedValue(new Error("offline"));
    expect(await restore()).toBe(false);
    expect(has(pet)).toBe(true);
  });
});
