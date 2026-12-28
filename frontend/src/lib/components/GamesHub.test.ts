import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flags, type Flags } from "$lib/flags";
import { GAMES } from "$lib/games";
import { updateProfile } from "$lib/profile.svelte";
import { WELCOME } from "$lib/shop/purse.svelte";
import { leaveNotice } from "$lib/table/notice";
import { setTheme } from "$lib/theme.svelte";
import GamesHub from "./GamesHub.svelte";

describe("GamesHub", () => {
  it("opens every game that is ready, none shown as coming soon", () => {
    render(GamesHub);
    for (const game of GAMES) {
      const name = screen.getByRole("heading", { level: 3, name: game.name });
      expect(name.closest("a")?.getAttribute("href")).toBe(`/${game.id}`);
    }
    const mahjong = screen.getByRole("link", { name: /Mahjong solitario/ });
    expect(mahjong.textContent).toContain("1 jugador");
    expect(screen.queryAllByText("Próximamente")).toHaveLength(0);
  });

  it("puts truco among the card games, the first of them", () => {
    render(GamesHub);
    const cards = screen.getByRole("region", { name: "Cartas sobre la mesa" });
    const names = within(cards).getAllByRole("heading", { level: 3 });
    expect(names[0].textContent).toBe("Truco");
    expect(names.length).toBeGreaterThan(1);
  });

  it("says its title in words too, and puts a match per player in each box", () => {
    const { container } = render(GamesHub);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Ignitro");
    const matches = (id: string) => container.querySelectorAll(`.matchbox.${id} .head`).length;
    expect(matches("truco")).toBe(6);
    expect(matches("naval")).toBe(2);
    expect(matches("bolita")).toBe(1);
  });

  it("has Nocturna by night on a wide screen, with nothing in her mouth, and never by day", () => {
    const screenIs = (wide: boolean) =>
      vi.stubGlobal("matchMedia", () => ({
        matches: wide,
        addEventListener: () => {},
        removeEventListener: () => {},
      }));
    try {
      for (const [night, wide] of [
        [true, true],
        [true, false],
        [false, true],
      ]) {
        screenIs(wide);
        setTheme(night ? "night" : "day");
        const { container, unmount } = render(GamesHub);
        expect(!!screen.queryByTestId("nocturna")).toBe(night && wide);
        expect(container.querySelector(".mascot image")).toBeNull();
        unmount();
      }
    } finally {
      vi.unstubAllGlobals();
      setTheme("auto");
    }
  });

  it("keeps the profile and the shared settings one tap away", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: /Tu perfil$/ }).getAttribute("href")).toBe(
      "/settings/profile",
    );
    expect(screen.getByRole("link", { name: /Ajustes/ }).getAttribute("href")).toBe("/settings");
    expect(screen.getByRole("button", { name: /Modo (noche|día)/ })).toBeTruthy();
    expect(screen.queryByTestId("purse")).toBeNull();
  });

  it("has the fósforos in the corner where there is a shop, and the profile in the bar", () => {
    (flags as Flags).shop = true;
    try {
      render(GamesHub);
      const purse = screen.getByRole("link", { name: `Tienda: tenés ${WELCOME} fósforos` });
      expect(purse.getAttribute("href")).toBe("/shop");
      expect(screen.queryByRole("link", { name: /Tu perfil$/ })).toBeNull();
      expect(screen.getByRole("link", { name: /Ajustes/ })).toBeTruthy();
    } finally {
      (flags as Flags).shop = false;
    }
  });
});

describe("GamesHub, sent there by a table", () => {
  beforeEach(() => updateProfile({ name: "Ana" }));
  afterEach(() => updateProfile({ name: "" }));

  it("says why in a pop-up, once", async () => {
    leaveNotice("game_gone");
    const { unmount } = render(GamesHub);
    expect(screen.getByRole("alertdialog", { name: "Esta partida ya no está" })).toBeTruthy();
    await fireEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
    unmount();
    render(GamesHub);
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("closes with Escape", async () => {
    leaveNotice("lobby_expired");
    render(GamesHub);
    expect(screen.getByRole("alertdialog", { name: "La mesa se cerró" })).toBeTruthy();
    await fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("waits for a new player's name", async () => {
    updateProfile({ name: "" });
    leaveNotice("game_gone");
    render(GamesHub);
    expect(screen.queryByRole("alertdialog")).toBeNull();
    updateProfile({ name: "Ana" });
    await tick();
    expect(screen.getByRole("alertdialog")).toBeTruthy();
  });
});
