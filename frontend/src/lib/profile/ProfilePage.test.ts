import { cleanup, fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Character } from "$lib/avatar/avatar";
import { CHARACTER_NAMES } from "$lib/avatar/names";
import { BACKSTORIES, backstoryOf } from "$lib/avatar/backstories";
import { flags, type Flags } from "$lib/flags";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import { OFFER } from "$lib/shop/offer";
import { addMatchsticks, addPaid, emptyPurse, purse, WELCOME } from "$lib/shop/purse.svelte";
import { FULL } from "$lib/shop/products";
import { toWinWith } from "$lib/story/roster";
import { setStory } from "$lib/story/story.svelte";
import { page, resetNav } from "$lib/setup/testNav.svelte";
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
  setStory({ hero: "rookie", won: ["neighborhood"] });
  emptyPurse();
  updateProfile({ ...DEFAULT_PROFILE, name: "Ana", character: "rookie_neighborhood" });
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
    expect(profile.character).toBe("huntress");
    expect(title()).toBe("Cazadora");
    expect(screen.getByText(BACKSTORIES.huntress.story.es)).toBeTruthy();
    expect(screen.queryByRole("img", { name: "Venezuela" })).toBeNull(); // no flags here
  });

  it("tells only how one still to win is won, and not who it is", async () => {
    render(ProfilePage);
    const locked = part("Modo Historia");
    const tap = async (c: Character) => {
      const at = toWinWith(profile.character).indexOf(c);
      const tile = locked.getAllByRole("button")[at];
      expect(tile.textContent).toContain("???");
      await fireEvent.click(tile);
      expect([title(), profile.character]).toEqual(["???", "rookie_neighborhood"]);
      expect(screen.queryByText(CHARACTER_NAMES[c])).toBeNull();
      expect(screen.queryByAltText(CHARACTER_NAMES[c])).toBeNull();
      expect(screen.queryByText(backstoryOf(c).story.es)).toBeNull();
      return screen.getByRole("status").textContent;
    };
    expect(await tap("barracuda")).toContain("Liga nacional: salí primero");
    expect(await tap("minstrel")).toContain("Liga provincial: salí primero");
    // Back to the one in use, who keeps what they were wearing.
    await fireEvent.click(part("Personajes").getByRole("button", { name: "Novato" }));
    expect([title(), profile.character]).toEqual(["Novato", "rookie_neighborhood"]);
  });

  it("has the clothes of the one shown, won and to win", async () => {
    render(ProfilePage);
    const clothes = part("Ropa");
    await fireEvent.click(clothes.getAllByRole("button", { name: /\?\?\?/ })[0]);
    expect([title(), profile.character]).toEqual(["Novato", "rookie_neighborhood"]);
    expect(screen.queryByText("Mundo")).toBeNull();
    await fireEvent.click(clothes.getByRole("button", { name: "La suya" }));
    expect(profile.character).toBe("rookie");
  });

  it("keeps the end of the story to itself", async () => {
    render(ProfilePage);
    await fireEvent.click(part("Modo Historia").getAllByRole("button").at(-1)!);
    expect(title()).toBe("???");
    expect(screen.queryByText(BACKSTORIES.rock.story.es)).toBeNull();
    expect(screen.queryByText(BACKSTORIES.rock.line.es)).toBeNull();
    expect(part("Ropa").queryAllByRole("button")).toHaveLength(0);
  });

  it("tries a skin on, sells it for its price and leaves it on", async () => {
    addMatchsticks(1000);
    const before = purse.matchsticks;
    render(ProfilePage);
    const clothes = part("Ropa");
    await fireEvent.click(clothes.getByRole("button", { name: /Karateca/ }));
    expect([profile.character, purse.matchsticks]).toEqual(["rookie_neighborhood", before]);
    expect(clothes.getByRole("button", { name: /Karateca.*bloqueado/ })).toBeTruthy();
    const sell = screen.getByRole("button", { name: /Comprar/ });
    expect(within(sell).getByLabelText("500 fósforos")).toBeTruthy();
    await fireEvent.click(sell);
    expect([profile.character, before - purse.matchsticks]).toEqual(["rookie_karate", 500]);
    expect(screen.queryByRole("button", { name: /Comprar/ })).toBeNull();
    // It is theirs: from now on a tap puts it on.
    await fireEvent.click(clothes.getByRole("button", { name: "La suya" }));
    await fireEvent.click(clothes.getByRole("button", { name: "Karateca" }));
    expect([profile.character, before - purse.matchsticks]).toEqual(["rookie_karate", 500]);
  });

  it("sells no skin to whoever has too few matchsticks", async () => {
    render(ProfilePage);
    await fireEvent.click(part("Ropa").getByRole("button", { name: /Cocinero/ }));
    const sell = screen.getByRole("button", { name: /Comprar/ }) as HTMLButtonElement;
    expect(sell.disabled).toBe(true);
  });

  it("offers Ignitro full to whoever is short for a skin", async () => {
    switches.payments = true;
    render(ProfilePage);
    await fireEvent.click(part("Ropa").getByRole("button", { name: /Cocinero/ }));
    await fireEvent.click(screen.getByRole("button", { name: /Comprar/ }));
    expect(page.state.sheet).toBe(OFFER);
    expect(purse.matchsticks).toBe(WELCOME);
  });

  it("sells the skins without the story too", () => {
    switches.story = false;
    render(ProfilePage);
    expect(part("Ropa").getAllByRole("button", { name: /bloqueado/ })).toHaveLength(3);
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
    addMatchsticks(1000);
    const before = purse.matchsticks;
    const change = await open();
    expect(within(change).getByLabelText("1000 fósforos")).toBeTruthy();
    await fireEvent.click(change);
    expect([profile.name, before - purse.matchsticks]).toEqual(["Beto", 1000]);
  });

  it("changes nothing with too few matchsticks", async () => {
    const change = await open();
    expect(change.disabled).toBe(true);
    expect(profile.name).toBe("Ana");
  });

  it("offers Ignitro full with too few, but not to whoever has it", async () => {
    switches.payments = true;
    await fireEvent.click(await open());
    expect([page.state.sheet, profile.name]).toEqual([OFFER, "Ana"]);
    cleanup();
    resetNav();
    addPaid(FULL);
    expect((await open()).disabled).toBe(true);
  });
});
