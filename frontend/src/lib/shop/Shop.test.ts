import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import ItemSheet from "./ItemSheet.svelte";
import { itemOf } from "./items";
import PlayingCard from "$lib/components/PlayingCard.svelte";
import { addFosforos, emptyPurse, usedBack, WELCOME } from "./purse.svelte";
import Shop from "./Shop.svelte";

beforeEach(() => {
  HTMLDialogElement.prototype.showModal ??= function () {
    this.setAttribute("open", "");
  };
  emptyPurse();
});
afterEach(emptyPurse);

describe("the shop", () => {
  it("says what there is to spend, and what is in use", () => {
    render(Shop);
    expect(screen.getByTestId("balance").textContent).toContain(String(WELCOME));
    expect(screen.getByRole("button", { name: /El de siempre/ }).textContent).toContain("En uso");
    expect(screen.getByRole("button", { name: /Azulejos/ }).textContent).toContain(
      String(itemOf("back-azulejos")!.price),
    );
  });

  it("buys a thing in its sheet, and then it is in use", async () => {
    const back = itemOf("back-ojos")!;
    render(ItemSheet, { item: back });
    await fireEvent.click(
      screen.getByRole("button", { name: `Comprar por ${back.price} fósforos` }),
    );
    expect(screen.getByRole("button", { name: "En uso" })).toHaveProperty("disabled", true);
  });

  it("says how many are missing, and lets it be bought once there are enough", async () => {
    const pet = itemOf("pet-carpincho")!;
    render(ItemSheet, { item: pet });
    const button = screen.getByRole("button", { name: RegExp(`Comprar por ${pet.price}`) });
    expect(button).toHaveProperty("disabled", true);
    expect(screen.getByText(`Te faltan ${pet.price - WELCOME} fósforos.`)).toBeTruthy();
    addFosforos(pet.price - WELCOME);
    await Promise.resolve();
    expect(button).toHaveProperty("disabled", false);
  });

  it("is nowhere where its flag is off: the cards keep their own back", () => {
    localStorage.setItem("purse", "{}");
    expect(usedBack()).toBeNull();
    render(PlayingCard, { faceDown: true });
    expect(screen.getByAltText("Dorso").getAttribute("src")).toBe("/cards/dorso.webp");
  });
});
