import { render, screen } from "@testing-library/svelte";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { page } = vi.hoisted(() => ({ page: { url: new URL("http://localhost/") } }));
vi.mock("$app/state", () => ({ page }));

import TabBar, { hasTabs } from "./TabBar.svelte";

const goTo = (path: string) => (page.url = new URL(path, "http://localhost"));
const here = () =>
  screen
    .getAllByRole("link")
    .filter((tab) => tab.getAttribute("aria-current"))
    .map((tab) => tab.getAttribute("aria-label"));

describe("the bar at the bottom", () => {
  beforeEach(() => goTo("/"));

  it("leads to the shop, the games and the player", () => {
    render(TabBar);
    expect(screen.getAllByRole("link").map((tab) => tab.getAttribute("href"))).toEqual([
      "/shop",
      "/",
      "/profile",
    ]);
  });

  it("shows icons alone, each with its name for a screen reader", () => {
    render(TabBar);
    for (const name of ["Tienda", "Juegos", "Vos"])
      expect(screen.getByRole("link", { name }).textContent?.trim()).toBe("");
  });

  it.each([
    ["/", ["Juegos"]],
    ["/truco", ["Juegos"]],
    ["/shop", ["Tienda"]],
    ["/stickers", ["Tienda"]],
    ["/profile", ["Vos"]],
    ["/settings/sound", []],
  ])("says where the player is at %s", (path, tabs) => {
    goTo(path);
    render(TabBar);
    expect(here()).toEqual(tabs);
  });

  it("is away while the player is in the middle of something", () => {
    for (const path of [
      "/",
      "/truco",
      "/escoba",
      "/shop",
      "/stickers",
      "/settings",
      "/settings/x",
      "/profile",
    ])
      expect(hasTabs(path), path).toBe(true);
    for (const path of ["/play/r1", "/truco/local", "/truco/learn", "/truco/story", "/dev"])
      expect(hasTabs(path), path).toBe(false);
  });
});
