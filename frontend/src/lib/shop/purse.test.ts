import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ITEMS, itemOf, itemOfPet, itemOfSkin, placeOf, SHELVES, type Item } from "./items";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import {
  addMatchsticks,
  buy,
  emptyPurse,
  gift,
  giveGifts,
  has,
  lacksPet,
  isUsed,
  openPurse,
  parsePurse,
  purse,
  setPaid,
  use,
  WELCOME,
} from "./purse.svelte";
import { sealed, unsealed } from "./seal";

const back = itemOf("back-eyes") as Item & { price: number };
const usual = itemOf("back-classic")!;
// As if this pet were sold for matchsticks and for money.
const pet = Object.assign(itemOf("pet-chick")!, { product: "pet_test" });

beforeEach(emptyPurse);
afterEach(emptyPurse);

describe("the shelves", () => {
  it("have one thing for everyone in each place, to go back to", () => {
    // A skin's is the avatar's own clothes, which are nothing of the shop's.
    const places = new Set(ITEMS.filter((item) => item.kind !== "skin").map(placeOf));
    for (const place of places) {
      const free = ITEMS.filter((item) => placeOf(item) === place && item.price === 0);
      // By day there is Nocturna, who is the night's.
      expect(free, place).toHaveLength(place === "pet:day" ? 0 : 1);
    }
  });

  it("have nothing twice, and each thing on one shelf but the skins, which are in the profile", () => {
    expect(new Set(ITEMS.map((item) => item.id)).size).toBe(ITEMS.length);
    const shelved = SHELVES.flatMap((shelf) => shelf.items);
    const shown = ITEMS.filter((item) => item.kind !== "skin");
    expect(shelved.map((item) => item.id).sort()).toEqual(shown.map((item) => item.id).sort());
  });
});

describe("buying with matchsticks", () => {
  it("takes the price once and puts the thing in use", async () => {
    expect(isUsed(usual)).toBe(true);
    expect(await buy(back)).toBe(true);
    expect(purse.matchsticks).toBe(WELCOME - back.price);
    expect([isUsed(back), isUsed(usual)]).toEqual([true, false]);
    expect(await buy(back)).toBe(true);
    expect(purse.matchsticks).toBe(WELCOME - back.price);
  });

  it("changes nothing without enough", async () => {
    expect(await buy(pet)).toBe(false);
    expect([has(pet), purse.matchsticks]).toEqual([false, WELCOME]);
  });

  it("lets the player go back to the usual one, and keeps what was bought", async () => {
    await buy(back);
    use(usual);
    expect([isUsed(usual), has(back)]).toEqual([true, true]);
  });

  it("doesn't let a thing be used before it is bought", () => {
    use(back);
    expect(isUsed(usual)).toBe(true);
  });
});

describe("a pet and its coats", () => {
  const dog = itemOfPet("dog");
  const beret = itemOf("coat-dog-beret")!;
  const topHat = itemOf("coat-cat-top-hat")!;

  it("start with Nocturna, and Popcorn and his coats are in the shop", () => {
    expect([isUsed(itemOfPet("cat")), has(dog), dog.price]).toEqual([true, false, 1000]);
    expect(isUsed(itemOf("coat-dog-own")!)).toBe(false);
    for (const item of ITEMS)
      if (item.kind === "coat" && item.price) expect(item.price, item.id).toBe(500);
  });

  it("sell no coat for a pet the player hasn't got", async () => {
    addMatchsticks(dog.price! + beret.price!);
    expect([lacksPet(beret), await buy(beret)]).toEqual([true, false]);
    expect(purse.matchsticks).toBe(WELCOME + dog.price! + beret.price!);
    expect([await buy(dog), await buy(beret), purse.matchsticks]).toEqual([true, true, WELCOME]);
    expect(isUsed(beret)).toBe(true);
  });

  it("live at home one by day and one by night, and a coat brings its own", async () => {
    const other = itemOfPet("turtle");
    addMatchsticks(dog.price! + beret.price! + other.price! + topHat.price!);
    await buy(dog);
    await buy(beret);
    await buy(other);
    expect([isUsed(other), isUsed(dog), isUsed(itemOfPet("cat"))]).toEqual([true, false, true]);
    use(beret);
    expect([isUsed(other), isUsed(dog)]).toEqual([false, true]);
    await buy(topHat);
    expect([isUsed(dog), isUsed(itemOfPet("cat")), isUsed(topHat)]).toEqual([true, true, true]);
  });

  it("leave Nocturna at home for a purse from when both came for free", () => {
    Object.assign(purse, parsePurse('{"matchsticks":40,"using":{"pet":"pet-home"}}'));
    expect([isUsed(itemOfPet("cat")), has(dog)]).toEqual([true, false]);
  });
});

describe("an avatar's skin", () => {
  const santa = itemOfSkin("rock_santa");
  afterEach(() => updateProfile({ ...DEFAULT_PROFILE }));

  it("costs 500 and is worn once bought, over whoever the player was", async () => {
    updateProfile({ character: "huntress" });
    addMatchsticks(1000);
    expect([santa.price, has(santa), await buy(santa)]).toEqual([500, false, true]);
    expect([purse.matchsticks, profile.character]).toEqual([WELCOME + 500, "rock_santa"]);
    updateProfile({ character: "rock" });
    expect([has(santa), isUsed(santa)]).toEqual([true, false]);
    use(santa);
    expect([isUsed(santa), purse.matchsticks]).toEqual([true, WELCOME + 500]);
  });

  it("isn't put on without enough", async () => {
    updateProfile({ character: "rock" });
    expect([await buy(santa), profile.character]).toEqual([false, "rock"]);
  });
});

describe("what was paid with money", () => {
  it("is theirs while Google Play says so, and leaves its place when the money is given back", () => {
    setPaid([pet.product!]);
    use(pet);
    expect([has(pet), isUsed(pet)]).toEqual([true, true]);
    setPaid([]);
    expect([has(pet), isUsed(pet), isUsed(itemOfPet("cat"))]).toEqual([false, false, true]);
  });

  it("doesn't take back what was bought with matchsticks", async () => {
    addMatchsticks(pet.price!);
    await buy(pet);
    setPaid([]);
    expect(has(pet)).toBe(true);
  });
});

describe("a gift", () => {
  it("is given once ever, alone or with others", () => {
    expect([gift("a", 30), gift("a", 30)]).toEqual([true, false]);
    giveGifts([
      ["a", 30],
      ["b", 5],
    ]);
    expect([purse.matchsticks, purse.gifts]).toEqual([WELCOME + 35, ["a", "b"]]);
  });
});

describe("the stored purse", () => {
  it("comes back as it was", async () => {
    await buy(back);
    gift("a", 12);
    expect(openPurse(localStorage.getItem("purse"))).toEqual({ ...purse });
  });

  it("starts with the welcome when there is none or it can't be read", () => {
    for (const raw of [null, "", "{", "7", '"x"'])
      expect(parsePurse(raw).matchsticks).toBe(WELCOME);
  });

  it("keeps what can be read, a newer version's things among it", () => {
    const kept = parsePurse(
      JSON.stringify({ matchsticks: 40, bought: ["back-of-tomorrow", 3], gifts: ["a", 1] }),
    );
    expect(kept).toMatchObject({ matchsticks: 40, bought: ["back-of-tomorrow"], gifts: ["a"] });
    expect(parsePurse('{"matchsticks":-5}').matchsticks).toBe(WELCOME);
  });
});

describe("the purse's seal", () => {
  const kept = () => localStorage.getItem("purse")!;

  it("breaks when the balance is edited by hand, and the purse starts again", () => {
    addMatchsticks(30);
    const edited = kept().replace(`"matchsticks":${WELCOME + 30}`, '"matchsticks":99999');
    expect(edited).not.toBe(kept());
    for (const developer of [true, false]) {
      expect(openPurse(kept(), developer).matchsticks).toBe(WELCOME + 30);
      expect(openPurse(edited, developer).matchsticks).toBe(WELCOME);
    }
  });

  it("is only missed in the developer build, which has purses from before it", () => {
    const old = '{"matchsticks":40,"bought":["back-eyes"]}';
    expect(openPurse(old, true)).toMatchObject({ matchsticks: 40, bought: ["back-eyes"] });
    expect(openPurse(old, false)).toMatchObject({ matchsticks: WELCOME, bought: [] });
  });

  it("is the same in every version, or the players' purses would be lost", () => {
    const text = '{"fosforos":40}';
    expect(sealed(text)).toBe(
      `90eb12505bf8388777f1b31a29c2281a1139fdf164b9b95250e712e46dfb64f0.${text}`,
    );
    expect(unsealed(sealed(text))).toBe(text);
  });
});
