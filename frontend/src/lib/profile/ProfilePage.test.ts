import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BACKSTORIES } from "$lib/avatar/backstories";
import { flags, type Flags } from "$lib/flags";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import { addFosforos, emptyPurse, purse, WELCOME } from "$lib/shop/purse.svelte";
import { setStory } from "$lib/story/story.svelte";
import { resetNav } from "$lib/setup/testNav.svelte";
import ProfilePage from "./ProfilePage.svelte";

vi.mock("$app/navigation", async () => ({
  pushState: (await import("$lib/setup/testNav.svelte")).pushState,
}));
vi.mock("$app/state", async () => ({
  page: (await import("$lib/setup/testNav.svelte")).page,
}));

const switches = flags as Flags;
const was = { ...switches };
beforeEach(() => {
  resetNav();
  switches.story = switches.shop = true;
  setStory({ hero: "novato", won: ["barrial"] });
  emptyPurse();
  updateProfile({ ...DEFAULT_PROFILE, name: "Ana", character: "novato_barrial" });
});
afterEach(() => {
  Object.assign(switches, was);
  setStory({});
  emptyPurse();
  updateProfile({ ...DEFAULT_PROFILE });
});

const title = () => screen.getByRole("heading", { level: 1 }).textContent;
const part = (name: string) => within(screen.getByRole("region", { name }));

describe("the profile", () => {
  it("puts an avatar on with one tap, and tells their story", async () => {
    render(ProfilePage);
    expect(title()).toBe("Novato");
    await fireEvent.click(part("Personajes").getByRole("button", { name: "Cazadora" }));
    expect(profile.character).toBe("cazadora");
    expect(title()).toBe("Cazadora");
    expect(screen.getByText(BACKSTORIES.cazadora.story.es)).toBeTruthy();
    expect(screen.queryByRole("img", { name: "Venezuela" })).toBeNull(); // no flags here
  });

  it("shows a locked one without putting it on, and how it is won", async () => {
    render(ProfilePage);
    const locked = part("Por ganar en la Historia");
    await fireEvent.click(locked.getByRole("button", { name: /Barracuda/ }));
    expect([title(), profile.character]).toEqual(["Barracuda", "novato_barrial"]);
    expect(screen.getByRole("status").textContent).toContain("Liga nacional: ganale la serie");
    await fireEvent.click(locked.getByRole("button", { name: /Payador/ }));
    expect(screen.getByRole("status").textContent).toContain("Liga provincial: salí primero");
    // Back to the one in use, who keeps what they were wearing.
    await fireEvent.click(part("Personajes").getByRole("button", { name: "Novato" }));
    expect([title(), profile.character]).toEqual(["Novato", "novato_barrial"]);
  });

  it("has the clothes of the one shown, won and to win", async () => {
    render(ProfilePage);
    const clothes = part("Ropa");
    await fireEvent.click(clothes.getByRole("button", { name: /Mundo/ }));
    expect(profile.character).toBe("novato_barrial");
    await fireEvent.click(clothes.getByRole("button", { name: "La suya" }));
    expect(profile.character).toBe("novato");
  });

  it("keeps the end of the story to itself", async () => {
    render(ProfilePage);
    await fireEvent.click(screen.getByRole("button", { name: /\?\?\?/ }));
    expect(title()).toBe("???");
    expect(screen.queryByText(BACKSTORIES.roca.story.es)).toBeNull();
    expect(screen.queryByText(BACKSTORIES.roca.line.es)).toBeNull();
    expect(part("Ropa").queryAllByRole("button")).toHaveLength(0);
  });

  it("tries a skin on, sells it for its price and leaves it on", async () => {
    addFosforos(1000);
    const before = purse.fosforos;
    render(ProfilePage);
    const clothes = part("Ropa");
    await fireEvent.click(clothes.getByRole("button", { name: /Karateca/ }));
    expect([profile.character, purse.fosforos]).toEqual(["novato_barrial", before]);
    const sell = screen.getByRole("button", { name: /Comprar/ });
    expect(within(sell).getByLabelText("500 fósforos")).toBeTruthy();
    await fireEvent.click(sell);
    expect([profile.character, before - purse.fosforos]).toEqual(["novato_karateca", 500]);
    expect(screen.queryByRole("button", { name: /Comprar/ })).toBeNull();
    // It is theirs: from now on a tap puts it on.
    await fireEvent.click(clothes.getByRole("button", { name: "La suya" }));
    await fireEvent.click(clothes.getByRole("button", { name: "Karateca" }));
    expect([profile.character, before - purse.fosforos]).toEqual(["novato_karateca", 500]);
  });

  it("says how many fósforos are missing for a skin", async () => {
    render(ProfilePage);
    await fireEvent.click(part("Ropa").getByRole("button", { name: /Cocinero/ }));
    const sell = screen.getByRole("button", { name: /Comprar/ }) as HTMLButtonElement;
    expect(sell.disabled).toBe(true);
    expect(screen.getByText(new RegExp(`Te faltan ${500 - WELCOME} fósforos`))).toBeTruthy();
  });

  it("sells the skins without the story too", () => {
    switches.story = false;
    render(ProfilePage);
    // Their own, what they have on from the story, and the three.
    expect(part("Ropa").getAllByRole("button", { name: /500/ })).toHaveLength(3);
  });

  it("has only everybody's avatars without the story, and nothing of the shop without it", () => {
    switches.story = switches.shop = false;
    render(ProfilePage);
    expect(part("Personajes").getAllByRole("button")).toHaveLength(10);
    expect(screen.queryByRole("region", { name: "Ropa" })).toBeNull();
    expect(screen.queryByRole("link", { name: /Dorso/ })).toBeNull();
  });
});

describe("the username's plate", () => {
  const open = async () => {
    render(ProfilePage);
    await fireEvent.click(screen.getByRole("button", { name: /Cambiar tu nombre/ }));
    const sheet = within(screen.getByRole("dialog"));
    await fireEvent.input(sheet.getByRole("textbox"), { target: { value: "Beto" } });
    return sheet.getByRole("button", { name: /Cambiarlo/ }) as HTMLButtonElement;
  };

  it("takes the price that its button says", async () => {
    addFosforos(1000);
    const before = purse.fosforos;
    const change = await open();
    expect(within(change).getByLabelText("1000 fósforos")).toBeTruthy();
    await fireEvent.click(change);
    expect([profile.name, before - purse.fosforos]).toEqual(["Beto", 1000]);
  });

  it("says how many are missing, and changes nothing", async () => {
    const change = await open();
    expect(change.disabled).toBe(true);
    expect(screen.getByText(new RegExp(`Te faltan ${1000 - WELCOME} fósforos`))).toBeTruthy();
    expect(profile.name).toBe("Ana");
  });
});
