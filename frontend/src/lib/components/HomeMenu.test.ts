import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import HomeMenu from "./HomeMenu.svelte";

describe("HomeMenu", () => {
  it("leads with one way to play, then rules and settings one level down", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /^Jugar/ }).getAttribute("href")).toBe("/play");
    expect(screen.getByRole("link", { name: /Reglamento/ }).getAttribute("href")).toBe("/rules");
    expect(screen.getByRole("link", { name: /^Ajustes/ }).getAttribute("href")).toBe("/settings");
    expect(screen.getByRole("link", { name: "Tu perfil" }).getAttribute("href")).toBe(
      "/settings/profile",
    );
  });

  it("shows learning as coming soon, not as a link", () => {
    render(HomeMenu);
    expect(screen.getByText("Aprender a jugar")).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Aprender a jugar/ })).toBeNull();
    expect(screen.getByText("Próximamente")).toBeTruthy();
  });
});
