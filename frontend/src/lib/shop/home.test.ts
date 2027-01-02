import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { itemOfPet } from "./items";
import { addMatchsticks, buy, emptyPurse, usedPet, visitorAt } from "./purse.svelte";

vi.mock("$lib/flags", async (original) => ({
  ...(await original<typeof import("$lib/flags")>()),
  flags: { shop: true },
}));

beforeEach(emptyPurse);
afterEach(emptyPurse);

const [DAY, NIGHT] = [false, true];

it("has Nocturna at home and at the tables at any hour, until there is a pet of the day", async () => {
  expect([usedPet(DAY), usedPet(NIGHT)]).toEqual(["cat", "cat"]);
  expect([visitorAt(DAY), visitorAt(NIGHT)]).toEqual(["cat", "cat"]);
  addMatchsticks(itemOfPet("dog").price!);
  await buy(itemOfPet("dog"));
  expect([usedPet(DAY), usedPet(NIGHT)]).toEqual(["dog", "cat"]);
  expect([visitorAt(DAY), visitorAt(NIGHT)]).toEqual(["dog", "cat"]);
});
