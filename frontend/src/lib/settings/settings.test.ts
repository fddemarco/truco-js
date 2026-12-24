import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_TIMING } from "$lib/animation";
import { DEFAULT_PROFILE, profile, updateProfile } from "$lib/profile.svelte";
import SettingsDialog from "./SettingsDialog.svelte";
import SettingsMenu from "./SettingsMenu.svelte";
import { settingsAt, settingsTab } from "./settings";

afterEach(() => updateProfile({ ...DEFAULT_PROFILE }));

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

  it("offers at a table only what that game has, and everything on the page", () => {
    const truco = titles({ game: "truco" });
    expect(truco).toContain("settings.controls.keyboard");
    expect(truco).not.toContain("settings.you"); // set before a game
    const other = titles({ game: "naval" });
    expect(other).toContain("settings.volume");
    expect(other).toContain("settings.speed");
    expect(other).not.toContain("settings.said");
    for (const title of [...truco, ...other, "settings.you"])
      expect(titles("page")).toContain(title);
  });

  it("has no tab with nothing in it", () => {
    expect(settingsAt({ game: "naval" }).map((tab) => tab.id)).not.toContain("controls");
    for (const tab of settingsAt("page")) expect(tab.blocks.length).toBeGreaterThan(0);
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
    updateProfile({ timing: { animations: 1, cantoMs: 1200, senaMs: 300 } });
    render(SettingsMenu, { place: "page", tab: "game", onTab: vi.fn() });
    const speed = screen.getByRole("region", { name: "Velocidad" });
    await fireEvent.click(within(speed).getByRole("button", { name: "Restablecer" }));
    expect(profile.timing).toEqual({ ...DEFAULT_TIMING, cantoMs: 1200, senaMs: 300 });
    expect(within(speed).queryByRole("button", { name: "Restablecer" })).toBeNull();
  });

  it("turns the music off and back to where it was", async () => {
    updateProfile({ musicVolume: 0.7 });
    render(SettingsMenu, { place: "page", tab: "sound", onTab: vi.fn() });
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
