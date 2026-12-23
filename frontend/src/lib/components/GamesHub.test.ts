import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { updateProfile } from "$lib/profile.svelte";
import { leaveNotice } from "$lib/table/notice";
import GamesHub from "./GamesHub.svelte";

describe("GamesHub", () => {
  it("opens every game that is ready, none shown as coming soon", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: /Truco/ }).getAttribute("href")).toBe("/truco");
    expect(screen.getByRole("link", { name: /Escoba de 15/ }).getAttribute("href")).toBe("/escoba");
    expect(screen.getByRole("link", { name: /Chinchón/ }).getAttribute("href")).toBe("/chinchon");
    expect(screen.getByRole("link", { name: /^Conga/ }).getAttribute("href")).toBe("/conga");
    expect(screen.getByRole("link", { name: /Chancho va/ }).getAttribute("href")).toBe("/chancho");
    expect(screen.getByRole("link", { name: /Casita robada/ }).getAttribute("href")).toBe(
      "/casita",
    );
    expect(screen.getByRole("link", { name: /Dominó/ }).getAttribute("href")).toBe("/domino");
    expect(screen.getByRole("link", { name: /Letrero/ }).getAttribute("href")).toBe("/palabras");
    expect(screen.getByRole("link", { name: /^Solitario/ }).getAttribute("href")).toBe(
      "/solitario",
    );
    const mahjong = screen.getByRole("link", { name: /Mahjong solitario/ });
    expect(mahjong.getAttribute("href")).toBe("/mahjong");
    expect(mahjong.textContent).toContain("1 jugador");
    expect(screen.getByRole("link", { name: /Generala/ }).getAttribute("href")).toBe("/generala");
    expect(screen.getByRole("link", { name: /Batalla naval/ }).getAttribute("href")).toBe("/naval");
    expect(screen.getByRole("link", { name: /Póker/ }).getAttribute("href")).toBe("/poker");
    expect(screen.getByRole("link", { name: /la bolita/ }).getAttribute("href")).toBe("/bolita");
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

  it("keeps the profile and the shared settings one tap away", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: "Tu perfil" }).getAttribute("href")).toBe(
      "/settings/profile",
    );
    expect(screen.getByRole("link", { name: /Ajustes/ }).getAttribute("href")).toBe("/settings");
    expect(screen.getByRole("button", { name: /Modo (noche|día)/ })).toBeTruthy();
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
