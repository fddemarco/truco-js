import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHARACTERS, type Character } from "$lib/avatar/avatar";
import { flags, type Flags } from "$lib/flags";
import { itemOfSkin } from "$lib/shop/items";
import { addFosforos, buy, emptyPurse } from "$lib/shop/purse.svelte";
import { toWinWith } from "$lib/story/roster";
import { setStory } from "$lib/story/story.svelte";
import CharacterPicker from "./CharacterPicker.svelte";

const switches = flags as Flags;
const was = { ...switches };
beforeEach(() => {
  switches.story = switches.shop = true;
  setStory({ hero: "novata", won: ["barrial"] });
});
afterEach(() => {
  Object.assign(switches, was);
  emptyPurse();
  setStory({});
});
const toWin = () => within(screen.getByRole("group", { name: "Por ganar en la Historia" }));
const avatars = () => within(screen.getByRole("group", { name: "Personaje" }));

describe("the avatar picker", () => {
  it("has only everybody's avatars without the story", () => {
    switches.story = false;
    render(CharacterPicker, { value: "novato", onChange: vi.fn() });
    expect(avatars().getAllByRole("button")).toHaveLength(CHARACTERS.length);
    expect(screen.queryByRole("group", { name: "Ropa" })).toBeNull();
  });

  it("gives the ones won, and says how to win the others", async () => {
    const onChange = vi.fn();
    render(CharacterPicker, { value: "roca", onChange });
    const tile = (c: Character) => toWin().getAllByRole("button")[toWinWith("roca").indexOf(c)];
    expect(toWin().queryByText(/Payador|Cantera/)).toBeNull(); // who they are isn't told
    await fireEvent.click(tile("payador"));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("status").textContent?.trim()).toBe("Liga provincial: salí primero");
    await fireEvent.click(tile("cantera"));
    expect(screen.getByRole("status").textContent?.trim()).toBe("Liga barrial: ganale la serie");
    await fireEvent.click(avatars().getByRole("button", { name: /Chispita/ }));
    expect(onChange).toHaveBeenCalledWith("chispita");
    expect(screen.getByRole("status").textContent?.trim()).toBe("Tocá uno para ver cómo se gana.");
  });

  it("has the skins that were bought, and sells none", async () => {
    addFosforos(500);
    await buy(itemOfSkin("roca_noel"));
    render(CharacterPicker, { value: "roca", onChange: vi.fn() });
    const clothes = within(screen.getByRole("group", { name: "Ropa" }));
    expect(clothes.getByRole("button", { name: "Papá Noel" })).toBeTruthy();
    expect(clothes.queryByRole("button", { name: /Tanguero/ })).toBeNull();
  });

  it("keeps the end of the story to itself", async () => {
    const { unmount } = render(CharacterPicker, { value: "roca", onChange: vi.fn() });
    const last = toWin().getAllByRole("button").at(-1)!;
    expect(last.textContent).toContain("???");
    expect(screen.getByText("?")).toBeTruthy(); // and not its shape
    expect(screen.queryByRole("group", { name: "Ropa" })).toBeNull();
    await fireEvent.click(last);
    expect(screen.getByRole("status").textContent).toContain("Nadie sabe quién es");
    unmount();
    setStory({ final: true });
    render(CharacterPicker, { value: "roca", onChange: vi.fn() });
    expect(screen.queryByText("?")).toBeNull();
    const clothes = within(screen.getByRole("group", { name: "Ropa" }));
    expect(clothes.getByRole("button", { name: "Campeón" })).toBeTruthy();
  });

  it("dresses the one chosen in what was won", async () => {
    const onChange = vi.fn();
    render(CharacterPicker, { value: "novato_barrial", onChange });
    expect(
      avatars()
        .getByRole("button", { name: /Novato/ })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    const clothes = within(screen.getByRole("group", { name: "Ropa" }));
    expect(clothes.getAllByRole("button")).toHaveLength(5);
    expect(clothes.getByRole("button", { name: "Barrio" }).getAttribute("aria-pressed")).toBe(
      "true",
    );
    await fireEvent.click(clothes.getAllByRole("button", { name: /\?\?\?/ })[0]);
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.click(clothes.getByRole("button", { name: "La suya" }));
    expect(onChange).toHaveBeenCalledWith("novato");
  });
});
