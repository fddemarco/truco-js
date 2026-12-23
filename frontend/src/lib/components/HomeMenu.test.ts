import { fireEvent, render, screen } from "@testing-library/svelte";
import { describe, expect, it, vi } from "vitest";

const { createRoom, goto } = vi.hoisted(() => ({
  createRoom: vi.fn(async (_: unknown): Promise<{ id: string } | { error: string }> => ({
    id: "r1",
  })),
  goto: vi.fn(),
}));
vi.mock("$lib/room/room.svelte", () => ({ createRoom }));
vi.mock("$app/navigation", () => ({ goto }));

import GameHome from "./GameHome.svelte";
import HomeMenu from "./HomeMenu.svelte";

describe("HomeMenu", () => {
  it("makes a room in one tap, and goes to it", async () => {
    render(HomeMenu);
    await fireEvent.click(screen.getByRole("button", { name: /^Crear sala/ }));
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith("/play/r1"));
  });

  it("says why a room can't be made, and lets the player try again", async () => {
    createRoom.mockResolvedValueOnce({ error: "Sin conexión" });
    render(HomeMenu);
    await fireEvent.click(screen.getByRole("button", { name: /^Crear sala/ }));
    expect((await screen.findByRole("alert")).textContent).toContain("Sin conexión");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /^Crear sala/ }).disabled).toBe(
      false,
    );
  });

  it("offers this device, then rules and settings one level down", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /^Partida local/ }).getAttribute("href")).toBe(
      "/truco/local",
    );
    expect(screen.getByRole("link", { name: /Reglamento/ }).getAttribute("href")).toBe(
      "/truco/rules",
    );
    expect(screen.getByRole("link", { name: /^Ajustes/ }).getAttribute("href")).toBe("/settings");
    expect(screen.getByRole("link", { name: "Tu perfil" }).getAttribute("href")).toBe(
      "/settings/profile",
    );
  });

  it("links to the learning path", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /Aprender a jugar/ }).getAttribute("href")).toBe(
      "/truco/learn",
    );
    expect(screen.queryByText("Próximamente")).toBeNull();
  });

  it("is titled Truco, and says the answer its matches spell", () => {
    render(HomeMenu);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Truco");
    expect(screen.getByText("¡Quiero!")).toBeTruthy();
  });

  it("goes back to the games hub", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /Juegos/ }).getAttribute("href")).toBe("/");
  });
});

describe.each([
  "escoba",
  "chinchon",
  "conga",
  "chancho",
  "casita",
  "canasta",
  "domino",
  "palabras",
  "generala",
  "naval",
  "poker",
] as const)("the home of %s", (game) => {
  it("has the same two ways to play", async () => {
    goto.mockClear();
    createRoom.mockClear();
    render(GameHome, { game });
    expect(screen.getByRole("link", { name: /^Partida local/ }).getAttribute("href")).toBe(
      `/${game}/local`,
    );
    await fireEvent.click(screen.getByRole("button", { name: /^Crear sala/ }));
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith("/play/r1"));
    expect(createRoom).toHaveBeenCalledWith(expect.objectContaining({ id: game }));
  });
});
