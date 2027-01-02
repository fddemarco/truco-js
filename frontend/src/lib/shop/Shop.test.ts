import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ItemSheet from "./ItemSheet.svelte";
import { itemOf, type Item } from "./items";
import PlayingCard from "$lib/components/PlayingCard.svelte";
import { addFosforos, buy, emptyPurse, isUsed, purse, usedBack, WELCOME } from "./purse.svelte";
import { openSheet } from "$lib/setup/sheets";
import { flags, type Flags } from "$lib/flags";
import { pretend, refundAll } from "./pretend";
import { till } from "./till.svelte";
import { OFFER } from "./offer";
import Shop from "./Shop.svelte";

vi.mock("$lib/setup/sheets", () => ({ openSheet: vi.fn(), closeSheets: vi.fn() }));

type Priced = Item & { price: number };
const tiles = itemOf("back-azulejos") as Priced;
const pochoclo = itemOf("pet-pochoclo") as Priced;

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.setAttribute("open", "");
  };
  emptyPurse();
  vi.mocked(openSheet).mockClear();
});
afterEach(emptyPurse);

describe("the shop", () => {
  const tile = (name: RegExp) => screen.getByRole("button", { name });
  const worn = (name: RegExp) => tile(name).getAttribute("aria-pressed");

  it("puts on what the player has with a tap, and says it with no words", async () => {
    addFosforos(tiles.price);
    await buy(tiles);
    render(Shop);
    expect([worn(/^Azulejos/), worn(/^El de siempre/)]).toEqual(["true", "false"]);
    await fireEvent.click(tile(/^El de siempre/));
    expect([worn(/^Azulejos/), worn(/^El de siempre/)]).toEqual(["false", "true"]);
    expect(tile(/^El de siempre/).textContent?.trim()).toBe("El de siempre");
    expect(openSheet).not.toHaveBeenCalled();
  });

  it("opens what they don't have, with its price in sight", async () => {
    render(Shop);
    expect(tile(/^Pochoclo 1000/).hasAttribute("aria-pressed")).toBe(false);
    await fireEvent.click(tile(/^Pochoclo 1000/));
    expect(openSheet).toHaveBeenCalledWith("pet-pochoclo");
    expect(purse.fosforos).toBe(WELCOME);
  });

  it("buys a thing in its sheet, and puts it on", async () => {
    addFosforos(tiles.price);
    render(ItemSheet, { item: tiles });
    await fireEvent.click(tile(new RegExp(`^Comprar por ${tiles.price} fósforos`)));
    expect(isUsed(tiles)).toBe(true);
  });

  it("lets a thing be bought once there are enough fósforos", async () => {
    render(ItemSheet, { item: pochoclo });
    const missing = pochoclo.price - WELCOME;
    expect(tile(/^Comprar por 1000/)).toHaveProperty("disabled", true);
    addFosforos(missing);
    await tick();
    expect(tile(/^Comprar por 1000/)).toHaveProperty("disabled", false);
  });

  it("sends whoever wants a coat to its pet first", async () => {
    render(ItemSheet, { item: itemOf("coat-dog-boina")! });
    expect(screen.queryByRole("button", { name: /^Comprar/ })).toBeNull();
    await fireEvent.click(tile(/^Ver a Pochoclo/));
    expect(openSheet).toHaveBeenCalledWith("pet-pochoclo");
  });

  describe("Ignitro completo", () => {
    const switches = flags as Flags;
    const were = { ...switches };
    beforeEach(() => {
      Object.assign(switches, { shop: true, payments: true });
      refundAll();
      till.prices = {};
    });
    afterEach(() => {
      Object.assign(switches, were);
      refundAll();
      till.prices = {};
    });

    it("is sold for money and brings its things, which aren't sold for fósforos", async () => {
      addFosforos(9999);
      expect(await buy(itemOf("pet-shark")!)).toBe(false);
      render(Shop);
      expect(tile(/^Sharky Completo/)).toBeTruthy();
      await fireEvent.click(await screen.findByRole("button", { name: /^Comprar por US\$/ }));
      expect(await screen.findByText(/Ya lo tenés/)).toBeTruthy();
      expect(tile(/^Sharky/).textContent).not.toContain("Completo");
      await fireEvent.click(tile(/^Pochoclo$/)); // its price is gone: a tap puts it on
      expect(isUsed(pochoclo)).toBe(true);
    });

    it("can't be bought without its price, and asks for it again", async () => {
      vi.spyOn(pretend, "prices").mockResolvedValueOnce({});
      render(Shop);
      await fireEvent.click(await screen.findByRole("button", { name: "Ver el precio" }));
      expect(await screen.findByRole("button", { name: /^Comprar por US\$/ })).toBeTruthy();
    });

    it("is offered by a tap on what there are too few fósforos for", async () => {
      const { unmount } = render(Shop);
      await fireEvent.click(tile(/^Pochoclo 1000/));
      expect(openSheet).toHaveBeenCalledExactlyOnceWith(OFFER);
      addFosforos(1000);
      await fireEvent.click(tile(/^Pochoclo 1000/));
      expect(openSheet).toHaveBeenLastCalledWith("pet-pochoclo");
      unmount();
    });

    it("is offered by the price in a thing's sheet too, which takes nothing", async () => {
      render(ItemSheet, { item: pochoclo });
      await fireEvent.click(tile(/^Comprar por 1000/));
      expect(openSheet).toHaveBeenCalledExactlyOnceWith(OFFER);
      expect(purse.fosforos).toBe(WELCOME);
    });

    it("isn't in a shop that takes no money, nor are its things", () => {
      switches.payments = false;
      render(Shop);
      expect(screen.queryByRole("heading", { name: "Ignitro completo" })).toBeNull();
      expect(screen.queryByRole("button", { name: /^Sharky/ })).toBeNull();
    });
  });

  it("is nowhere where its flag is off: the cards keep their own back", () => {
    localStorage.setItem("purse", "{}");
    expect(usedBack()).toBeNull();
    render(PlayingCard, { faceDown: true });
    expect(screen.getByAltText("Dorso").getAttribute("src")).toBe("/cards/dorso.webp");
  });
});
