import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ItemSheet from "./ItemSheet.svelte";
import { itemOf } from "./items";
import PlayingCard from "$lib/components/PlayingCard.svelte";
import { addFosforos, buy, emptyPurse, isUsed, purse, usedBack, WELCOME } from "./purse.svelte";
import { openSheet } from "$lib/setup/sheets";
import Shop from "./Shop.svelte";

vi.mock("$lib/setup/sheets", () => ({ openSheet: vi.fn(), closeSheets: vi.fn() }));

const tiles = itemOf("back-azulejos")!;
const pochoclo = itemOf("pet-pochoclo")!;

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

  it("says how many are missing, and lets it be bought once there are enough", async () => {
    render(ItemSheet, { item: pochoclo });
    const missing = pochoclo.price - WELCOME;
    expect(tile(/^Comprar por 1000/)).toHaveProperty("disabled", true);
    expect(screen.getByText(`Te faltan ${missing} fósforos.`)).toBeTruthy();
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

  it("is nowhere where its flag is off: the cards keep their own back", () => {
    localStorage.setItem("purse", "{}");
    expect(usedBack()).toBeNull();
    render(PlayingCard, { faceDown: true });
    expect(screen.getByAltText("Dorso").getAttribute("src")).toBe("/cards/dorso.webp");
  });
});
