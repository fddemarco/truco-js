import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import GamesHub from "./GamesHub.svelte";

describe("GamesHub", () => {
  it("opens the games that are ready and shows the one still being built as coming soon", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: /Truco/ }).getAttribute("href")).toBe("/truco");
    expect(screen.getByRole("link", { name: /Escoba de 15/ }).getAttribute("href")).toBe("/escoba");
    expect(screen.getByRole("link", { name: /Chinchón/ }).getAttribute("href")).toBe("/chinchon");
    expect(screen.getByRole("heading", { name: "Chancho va" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Chancho va/ })).toBeNull();
    expect(screen.getAllByText("Próximamente")).toHaveLength(1);
  });

  it("keeps the profile and the shared settings one tap away", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: "Tu perfil" }).getAttribute("href")).toBe(
      "/settings/profile",
    );
    expect(screen.getByRole("link", { name: /Ajustes/ }).getAttribute("href")).toBe("/settings");
  });
});
