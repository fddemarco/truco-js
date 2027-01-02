import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { flags, type Flags } from "$lib/flags";
import { DEFAULT_PROFILE, parseProfile, profile, updateProfile } from "$lib/profile.svelte";
import { addMatchsticks, emptyPurse, purse, WELCOME } from "$lib/shop/purse.svelte";
import { nameAs, rename, renamePrice, tidy } from "./username";

const switches = flags as Flags;
const shop = switches.shop;
beforeEach(() => {
  switches.shop = true;
  emptyPurse();
  updateProfile({ ...DEFAULT_PROFILE, name: "Ana" });
});
afterEach(() => {
  switches.shop = shop;
  emptyPurse();
  updateProfile({ ...DEFAULT_PROFILE });
});

describe("changing the username", () => {
  it("costs 1000 matchsticks more each time", async () => {
    addMatchsticks(6000);
    for (const [name, price] of [
      ["Beto", 1000],
      ["Caro", 2000],
      ["Dani", 3000],
    ] as const) {
      const before = purse.matchsticks;
      expect(renamePrice()).toBe(price);
      expect(await rename(name)).toBe(true);
      expect([profile.name, before - purse.matchsticks]).toEqual([name, price]);
    }
    expect(parseProfile(localStorage.getItem("profile"))).toMatchObject({
      name: "Dani",
      renames: 3,
    });
  });

  it("is free the first time, for who was never asked", async () => {
    updateProfile({ name: "" });
    expect(nameAs("shadow")).toBe("Sombra");
    expect(await rename("Beto")).toBe(true);
    expect([nameAs("shadow"), profile.renames, purse.matchsticks]).toEqual(["Beto", 0, WELCOME]);
  });

  it("changes nothing without enough of them", async () => {
    expect(await rename("Beto")).toBe(false);
    expect([profile.name, profile.renames, purse.matchsticks]).toEqual(["Ana", 0, WELCOME]);
  });

  it("never charges for the same name, or for none", async () => {
    addMatchsticks(5000);
    for (const name of ["Ana", "  Ana ", "", "   "]) expect(await rename(name)).toBe(false);
    expect(purse.matchsticks).toBe(WELCOME + 5000);
  });

  it("is free where there are no matchsticks, and doesn't raise the price", async () => {
    switches.shop = false;
    expect(renamePrice()).toBe(0);
    expect(await rename("Beto")).toBe(true);
    expect([profile.name, purse.matchsticks]).toEqual(["Beto", WELCOME]);
    switches.shop = true;
    expect(renamePrice()).toBe(1000);
  });
});

describe("a username", () => {
  it("is cut to fit, with single spaces", () => {
    expect(tidy("  Ana   María ")).toBe("Ana María");
    expect(tidy("Maximiliano Alejandro")).toBe("Maximiliano Ale");
  });

  it("from before the limit is kept whole", () => {
    const name = "Maximiliano Alejandro";
    expect(parseProfile(JSON.stringify({ name })).name).toBe(name);
  });
});
