import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import GamesHub from "./GamesHub.svelte";

describe("GamesHub", () => {
  it("opens truco and shows the games still being built as coming soon", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: /Truco/ }).getAttribute("href")).toBe("/truco");
    for (const name of ["Escoba de 15", "Chinchón", "Chancho va"]) {
      expect(screen.getByRole("heading", { name })).toBeTruthy();
      expect(screen.queryByRole("link", { name: new RegExp(name) })).toBeNull();
    }
    expect(screen.getAllByText("Próximamente")).toHaveLength(3);
  });

  it("keeps the profile and the shared settings one tap away", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: "Tu perfil" }).getAttribute("href")).toBe(
      "/settings/profile",
    );
    expect(screen.getByRole("link", { name: /Ajustes/ }).getAttribute("href")).toBe("/settings");
  });
});
