import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flags } from "$lib/flags";
import { itemOf, ITEMS } from "./items";
import { pretend, refundAll, setNextOutcome, settlePending } from "./pretend";
import { FULL } from "./products";
import { buy, emptyPurse, has, hasFull, isUsed, purse, WELCOME } from "./purse.svelte";
import { askPrices, pay, restore, till } from "./till.svelte";

// As if this pet were sold by itself.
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
    expect(await pay(pet.product, pet)).toBe("bought");
    expect([has(pet), isUsed(pet)]).toEqual([true, true]);
  });

  it("gives nothing when it is cancelled or fails", async () => {
    setNextOutcome("cancelled");
    expect(await pay(pet.product, pet)).toBe("cancelled");
    setNextOutcome("failed");
    expect(await pay(pet.product, pet)).toBe("failed");
    expect([has(pet), till.busy]).toEqual([false, false]);
  });

  it("waits for a payment in cash, and gives the thing once it arrives", async () => {
    setNextOutcome("pending");
    expect(await pay(pet.product, pet)).toBe("pending");
    expect([has(pet), till.pending]).toEqual([false, [pet.product]]);
    settlePending();
    await restore();
    expect([has(pet), till.pending]).toEqual([true, []]);
  });

  it("only sells what has a product", async () => {
    await askPrices();
    expect(Object.keys(till.prices).sort()).toEqual([FULL, pet.product].sort());
  });

  it("gives the whole shop with Ignitro completo, and puts on only what was wanted", async () => {
    const [shark, back] = [itemOf("pet-shark")!, itemOf("back-sol")!];
    expect(await pay(FULL, back)).toBe("bought");
    expect([has(shark), isUsed(shark), has(back), isUsed(back)]).toEqual([true, false, true, true]);
    expect(ITEMS.filter((item) => !has(item))).toEqual([]);
    expect([purse.fosforos, purse.bought]).toEqual([WELCOME, []]);
    expect(hasFull()).toBe(flags.shop);
  });

  it("gives with another product only its own thing", async () => {
    await pay(pet.product, pet);
    expect(ITEMS.filter((item) => item.price !== 0 && has(item))).toEqual([pet]);
  });
});

describe("asking what was bought", () => {
  it("takes back what Google gave the money back for", async () => {
    await pay(pet.product, pet);
    refundAll();
    expect(await restore()).toBe(true);
    expect(has(pet)).toBe(false);
  });

  it("leaves what fósforos bought when Ignitro completo is given back", async () => {
    const tiles = itemOf("back-azulejos")!;
    await buy(tiles);
    await pay(FULL);
    refundAll();
    await restore();
    expect(ITEMS.filter(has).filter((item) => item.price !== 0)).toEqual([tiles]);
  });

  it("changes nothing when nobody answers", async () => {
    await pay(pet.product, pet);
    vi.spyOn(pretend, "owned").mockRejectedValue(new Error("offline"));
    expect(await restore()).toBe(false);
    expect(has(pet)).toBe(true);
  });
});
