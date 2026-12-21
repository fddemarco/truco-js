import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import GamesHub from "./GamesHub.svelte";

describe("GamesHub", () => {
  it("opens every game that is ready, none shown as coming soon", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: /Truco/ }).getAttribute("href")).toBe("/truco");
    expect(screen.getByRole("link", { name: /Escoba de 15/ }).getAttribute("href")).toBe("/escoba");
    expect(screen.getByRole("link", { name: /Chinchón/ }).getAttribute("href")).toBe("/chinchon");
    expect(screen.getByRole("link", { name: /Chancho va/ }).getAttribute("href")).toBe("/chancho");
    expect(screen.queryAllByText("Próximamente")).toHaveLength(0);
  });

  it("keeps the profile and the shared settings one tap away", () => {
    render(GamesHub);
    expect(screen.getByRole("link", { name: "Tu perfil" }).getAttribute("href")).toBe(
      "/settings/profile",
    );
    expect(screen.getByRole("link", { name: /Ajustes/ }).getAttribute("href")).toBe("/settings");
  });
});
