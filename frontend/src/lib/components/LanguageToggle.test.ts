import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import { i18n, setLocale } from "$lib/i18n.svelte";
import GameHome from "./GameHome.svelte";
import GamesHub from "./GamesHub.svelte";
import HomeMenu from "./HomeMenu.svelte";
import LanguageToggle from "./LanguageToggle.svelte";

describe("LanguageToggle", () => {
  afterEach(() => {
    setLocale("es");
    localStorage.clear();
  });

  it("lights the current language and switches to the other, remembering it", async () => {
    render(LanguageToggle);
    const es = screen.getByRole("button", { name: "ES, Español" });
    const en = screen.getByRole("button", { name: "EN, English" });
    expect(es.getAttribute("aria-pressed")).toBe("true");
    expect(en.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(en);
    expect(i18n.locale).toBe("en");
    expect(localStorage.getItem("locale")).toBe("en");
    expect(en.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("group", { name: "Language" })).toBeTruthy();
  });

  it.each([
    ["the hub", () => render(GamesHub)],
    ["truco's home", () => render(HomeMenu)],
    ["a card game's home", () => render(GameHome, { game: "escoba" })],
  ])("sits in the corner of %s", (_, show) => {
    show();
    expect(screen.getByRole("group", { name: "Idioma" })).toBeTruthy();
  });
});
