import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import HomeMenu from "./HomeMenu.svelte";

describe("HomeMenu", () => {
  it("leads with playing online or on this device, then rules and settings one level down", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /^Jugar en línea/ }).getAttribute("href")).toBe(
      "/truco/play",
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

  it("goes back to the games hub", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /Juegos/ }).getAttribute("href")).toBe("/");
  });
});
