import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_TIMING } from "$lib/animation";
import { appScreen } from "$lib/screen.svelte";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import SettingsDialog from "./SettingsDialog.svelte";
import SettingsMenu from "./SettingsMenu.svelte";
import { cameFrom, origin } from "./origin.svelte";
import { settingsAt, settingsTab } from "./settings";

afterEach(() => {
  updateProfile({ ...DEFAULT_PROFILE });
  appScreen.keys = true;
});

const titles = (place: Parameters<typeof settingsAt>[0]) =>
  settingsAt(place).flatMap((tab) => tab.blocks.map((b) => b.title as string));

describe("the settings", () => {
  it("sends the old pages' links to the tab that has theirs now", () => {
    expect(settingsTab("look")).toBe("look");
    expect(settingsTab("keys")).toBe("controls");
    expect(settingsTab("speed")).toBe("game");
    expect(settingsTab("nope")).toBe("sound");
    expect(settingsTab(undefined)).toBe("sound");
  });

  it("offers a game's own settings only from that game, on the page and over its table", () => {
    for (const table of [true, false]) {
      expect(titles({ game: "truco", table })).toContain("settings.controls.keyboard");
      for (const game of ["naval", "escoba", null]) {
        const others = titles({ game, table });
        expect(others).toContain("settings.speed");
        for (const own of ["settings.controls.keyboard", "settings.inputs", "settings.said"])
          expect(others).not.toContain(own);
      }
    }
  });

  it("doesn't offer the table's speed in a game with its own", () => {
    expect(titles({ game: "ball", table: true })).not.toContain("settings.speed");
  });

  it("doesn't offer the keys where there are none", () => {
    appScreen.keys = false;
    for (const table of [true, false])
      expect(titles({ game: "truco", table })).not.toContain("settings.controls.keyboard");
  });

  it("leaves what goes to another page out of the table", () => {
    expect(titles({ game: "truco", table: false })).toContain("settings.about");
    expect(titles({ game: "truco", table: true })).not.toContain("settings.about");
  });

  it("has no tab with nothing in it", () => {
    expect(settingsAt({ game: "naval", table: true }).map((tab) => tab.id)).not.toContain(
      "controls",
    );
    for (const tab of settingsAt({ game: null, table: false }))
      expect(tab.blocks.length).toBeGreaterThan(0);
  });
});

describe("where the settings were opened from", () => {
  it("is the last page that isn't theirs, with its game", () => {
    cameFrom("/truco/learn", "truco");
    cameFrom("/settings/look", null);
    expect(origin).toEqual({ path: "/truco/learn", game: "truco" });
    cameFrom("/", null);
    expect(origin).toEqual({ path: "/", game: null });
  });
});

describe("the settings menu", () => {
  it("moves between tabs with a click and with the arrows", async () => {
    render(SettingsDialog, { game: "truco", onClose: () => {} });
    const selected = () => screen.getByRole("tab", { selected: true });
    expect(selected().textContent).toContain("Sonido");
    await fireEvent.click(screen.getByRole("tab", { name: "Juego" }));
    expect(screen.getByRole("slider", { name: "Cantos" })).toBeTruthy();
    await fireEvent.keyDown(selected(), { key: "ArrowDown" });
    expect(selected().textContent).toContain("Controles");
    expect(document.activeElement).toBe(selected());
    await fireEvent.keyDown(selected(), { key: "ArrowDown" }); // the last one: around to the first
    expect(selected().textContent).toContain("Sonido");
  });

  it("puts one setting back as it came, and leaves the others", async () => {
    updateProfile({ timing: { animations: 1, callMs: 1200, signalMs: 300 } });
    render(SettingsMenu, { place: { game: "truco", table: false }, tab: "game", onTab: vi.fn() });
    const speed = screen.getByRole("region", { name: "Velocidad" });
    await fireEvent.click(within(speed).getByRole("button", { name: "Restablecer" }));
    expect(profile.timing).toEqual({ ...DEFAULT_TIMING, callMs: 1200, signalMs: 300 });
    expect(within(speed).queryByRole("button", { name: "Restablecer" })).toBeNull();
  });

  it("turns the music off and back to where it was", async () => {
    updateProfile({ musicVolume: 0.7 });
    render(SettingsMenu, { place: { game: "truco", table: false }, tab: "sound", onTab: vi.fn() });
    const music = screen.getByRole("button", { name: "Música" });
    await fireEvent.click(music);
    expect(profile.musicVolume).toBe(0);
    await fireEvent.click(music);
    expect(profile.musicVolume).toBe(0.7);
    await fireEvent.click(screen.getByRole("switch", { name: "Silenciar todo" }));
    expect(profile.muted).toBe(true);
    await fireEvent.click(music); // asking for music is asking for sound
    expect(profile).toMatchObject({ muted: false, musicVolume: 0.7 });
  });
});
