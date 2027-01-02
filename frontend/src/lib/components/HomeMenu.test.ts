import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createRoom, goto } = vi.hoisted(() => ({
  createRoom: vi.fn(async (_: unknown): Promise<{ id: string } | { error: string }> => ({
    id: "r1",
  })),
  goto: vi.fn(),
}));
vi.mock("$lib/room/room.svelte", () => ({ createRoom }));
vi.mock("$app/navigation", () => ({ goto }));

import { ACHIEVEMENTS, collect } from "$lib/achievements/award";
import { setCounts } from "$lib/achievements/book.svelte";
import { flags, type Flags } from "$lib/flags";
import { GAMES } from "$lib/games";
import { updateProfile } from "$lib/profile.svelte";
import { emptyPurse } from "$lib/shop/purse.svelte";
import { setStory } from "$lib/story/story.svelte";
import GameHome from "./GameHome.svelte";
import HomeMenu from "./HomeMenu.svelte";

beforeEach(() => {
  goto.mockClear();
  updateProfile({ name: "Ana" });
});

describe("HomeMenu", () => {
  it("asks who the player is before their first room, and then makes it", async () => {
    updateProfile({ name: "" });
    render(HomeMenu);
    expect(screen.queryByRole("dialog")).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: /^Crear sala/ }));
    expect(goto).not.toHaveBeenCalled();
    await fireEvent.input(screen.getByRole("textbox"), { target: { value: "Ana" } });
    await fireEvent.click(screen.getByRole("button", { name: "Sentarme" }));
    await vi.waitFor(() => expect(goto).toHaveBeenCalledWith("/play/r1"));
  });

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

  it("offers this device and the rules, with the settings and the profile in its corner", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /^Partida local/ }).getAttribute("href")).toBe(
      "/truco/local",
    );
    expect(screen.getByRole("link", { name: /Reglamento/ }).getAttribute("href")).toBe(
      "/truco/rules",
    );
    expect(screen.getByRole("link", { name: /^Ajustes/ }).getAttribute("href")).toBe("/settings");
    expect(screen.getByRole("link", { name: /Tu perfil$/ }).getAttribute("href")).toBe("/profile");
  });

  it("links to the learning path", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /Aprender a jugar/ }).getAttribute("href")).toBe(
      "/truco/learn",
    );
    expect(screen.queryByText("Próximamente")).toBeNull();
  });

  it("puts the story first where its flag is on, with Match local shut until it begins", () => {
    const { unmount } = render(HomeMenu);
    expect(screen.queryByRole("link", { name: /^Historia/ })).toBeNull();
    unmount();
    (flags as Flags).story = true;
    try {
      const { unmount } = render(HomeMenu);
      expect(screen.getByRole("link", { name: /^Historia/ }).getAttribute("href")).toBe(
        "/truco/story",
      );
      const local = screen.getByRole<HTMLButtonElement>("button", { name: /^Partida local/ });
      expect(local.disabled).toBe(true);
      expect(local.textContent).toContain("Roca");
      unmount();
      setStory({ hero: "rookie", won: ["neighborhood"] });
      render(HomeMenu);
      expect(screen.getByRole("link", { name: /^Seguir la historia/ })).toBeTruthy();
      expect(screen.getByRole("link", { name: /^Partida local/ })).toBeTruthy();
    } finally {
      setStory({});
      (flags as Flags).story = false;
    }
  });

  it("is titled Truco", () => {
    render(HomeMenu);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Truco");
  });

  it("goes back to the games hub", () => {
    render(HomeMenu);
    expect(screen.getByRole("link", { name: /Juegos/ }).getAttribute("href")).toBe("/");
  });
});

describe.each([
  ["on the table", HomeMenu],
  ["plain", GameHome],
])("the achievements of a home %s", (_, Home) => {
  const switches = flags as Flags;
  const was = { ...switches };
  afterEach(() => {
    Object.assign(switches, was);
    setCounts({});
    emptyPurse();
  });
  const link = () => screen.getByRole("link", { name: /Logros/ }).textContent;

  it("have a mark while there are matchsticks to collect, and only then", async () => {
    Object.assign(switches, { shop: true, achievements: true });
    emptyPurse();
    setCounts({});
    render(Home, { game: "truco" });
    expect(link()).not.toContain("para cobrar");
    setCounts({ "truco.winner": 1 });
    await tick();
    expect(link()).toContain("Hay fósforos para cobrar");
    for (const each of ACHIEVEMENTS.truco.list) collect("truco", each);
    await tick();
    expect(link()).not.toContain("para cobrar");
  });

  it("have none where there is no shop to collect them in", () => {
    Object.assign(switches, { shop: false, achievements: true });
    setCounts({ "truco.winner": 1 });
    render(Home, { game: "truco" });
    expect(screen.queryByTestId("waiting")).toBeNull();
  });
});

// Truco's home is HomeMenu, above.
const others = GAMES.filter((g) => g.group !== "solitaires" && g.id !== "truco");
describe.each(others.map((g) => g.id))("the home of %s", (game) => {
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

const LEARN_PAGES = Object.keys(import.meta.glob("/src/routes/*/learn/+page.svelte"));
describe.each(GAMES.filter((g) => g.id !== "truco"))("learning $id", ({ id, lessons }) => {
  it("is offered at its home only when it has lessons, and then there is a page", () => {
    const has = lessons !== false;
    render(GameHome, { game: id });
    const link = screen.queryByRole("link", { name: /^Aprender a jugar/ });
    expect(link?.getAttribute("href")).toBe(has ? `/${id}/learn` : undefined);
    expect(LEARN_PAGES.includes(`/src/routes/${id}/learn/+page.svelte`)).toBe(has);
  });
});
