import { readFileSync } from "node:fs";
import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ThemeSettings from "$lib/components/ThemeSettings.svelte";
import ThemeToggle from "$lib/components/ThemeToggle.svelte";
import { setTheme, theme, THEME_KEY, watchTheme } from "./theme.svelte";

/** The device's dark mode, which a test turns on and off. */
function device(dark: boolean) {
  let heard: (() => void) | null = null;
  const media = {
    matches: dark,
    addEventListener: (_: string, f: () => void) => (heard = f),
    removeEventListener: () => (heard = null),
  };
  vi.stubGlobal("matchMedia", () => media);
  return {
    turn(on: boolean) {
      media.matches = on;
      heard?.();
    },
  };
}
const painted = () => document.documentElement.dataset.theme;

describe("day and night", () => {
  let stop = () => {};
  beforeEach(() => {
    localStorage.clear();
    setTheme("auto");
  });
  afterEach(() => {
    stop();
    stop = () => {};
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("follows the device until the player chooses", () => {
    const phone = device(true);
    stop = watchTheme();
    expect(theme.night).toBe(true);
    expect(painted()).toBe("night");
    phone.turn(false);
    expect(theme.night).toBe(false);
    expect(painted()).toBeUndefined();
    setTheme("night");
    phone.turn(true);
    phone.turn(false);
    expect(painted()).toBe("night");
  });

  it("switches with one tap from what is on screen, and remembers it", async () => {
    device(true);
    stop = watchTheme();
    render(ThemeToggle);
    await fireEvent.click(screen.getByRole("button", { name: "Modo día" }));
    expect(painted()).toBeUndefined();
    expect(localStorage.getItem(THEME_KEY)).toBe("day");
    await fireEvent.click(screen.getByRole("button", { name: "Modo noche" }));
    expect(painted()).toBe("night");
    expect(localStorage.getItem(THEME_KEY)).toBe("night");
  });

  it("goes back to the device's from the settings", async () => {
    device(false);
    stop = watchTheme();
    setTheme("night");
    render(ThemeSettings);
    const auto = screen.getByRole("button", { name: "Como el dispositivo" });
    expect(auto.getAttribute("aria-pressed")).toBe("false");
    await fireEvent.click(auto);
    expect(auto.getAttribute("aria-pressed")).toBe("true");
    expect(painted()).toBeUndefined();
  });

  it("changes with another tab", async () => {
    device(false);
    stop = watchTheme();
    localStorage.setItem(THEME_KEY, "night");
    window.dispatchEvent(new StorageEvent("storage", { key: THEME_KEY }));
    await tick();
    expect(painted()).toBe("night");
  });

  it.each([
    ["night", false, "night"],
    ["day", true, undefined],
    [null, true, "night"],
    [null, false, undefined],
    ["nonsense", true, "night"],
  ])("app.html paints %s with a dark device %s as the app does", (stored, dark, expected) => {
    device(dark);
    if (stored) localStorage.setItem(THEME_KEY, stored);
    delete document.documentElement.dataset.theme;
    const script = /<script>([\s\S]*?)<\/script>/.exec(readFileSync("src/app.html", "utf8"))![1];
    new Function(script)();
    expect(painted()).toBe(expected);
  });
});
