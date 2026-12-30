import { fireEvent, render, screen } from "@testing-library/svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import InstallCard from "$lib/components/InstallCard.svelte";
import ScreenButton from "$lib/components/ScreenButton.svelte";
import {
  appScreen,
  INSTALL_DISMISSED_KEY,
  isIos,
  toggleFullscreen,
  watchScreen,
  type InstallPromptEvent,
} from "./screen.svelte";

/** matchMedia answering `matches` for the queries that contain one of `on`. */
function media(on: string[]) {
  window.matchMedia = (query: string) =>
    ({
      matches: on.some((q) => query.includes(q)),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
}

function setFullscreen(el: Element | null) {
  Object.defineProperty(document, "fullscreenElement", { value: el, configurable: true });
}

const originalMatchMedia = window.matchMedia;
let unwatch: () => void = () => {};

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(document, "fullscreenEnabled", { value: true, configurable: true });
  setFullscreen(null);
});

afterEach(() => {
  unwatch();
  window.matchMedia = originalMatchMedia;
  Object.assign(appScreen, {
    touch: false,
    keys: true,
    supported: false,
    installed: false,
    fullscreen: false,
    ios: false,
    prompt: null,
    dismissed: false,
  });
});

describe("watchScreen", () => {
  it("offers full screen on a touch screen whose browser allows it", () => {
    media(["pointer: coarse"]);
    unwatch = watchScreen();
    expect(appScreen.canFullscreen).toBe(true);
  });

  it("offers nothing on a computer: its browser has its own full screen", () => {
    media([]);
    unwatch = watchScreen();
    expect(appScreen.canFullscreen).toBe(false);
  });

  it("offers nothing where the browser refuses full screen (an iPhone)", () => {
    media(["pointer: coarse"]);
    Object.defineProperty(document, "fullscreenEnabled", { value: false, configurable: true });
    unwatch = watchScreen();
    expect(appScreen.canFullscreen).toBe(false);
  });

  it("offers neither full screen nor installing in the installed app", () => {
    media(["pointer: coarse", "display-mode: standalone"]);
    unwatch = watchScreen();
    window.dispatchEvent(new Event("beforeinstallprompt"));
    expect(appScreen.installed).toBe(true);
    expect(appScreen.canFullscreen).toBe(false);
    expect(appScreen.canInstall).toBe(false);
  });

  it("keeps Chrome's install prompt for the card, and drops it once installed", () => {
    media(["pointer: coarse"]);
    unwatch = watchScreen();
    expect(appScreen.canInstall).toBe(false);
    const event = new Event("beforeinstallprompt", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(appScreen.canInstall).toBe(true);
    window.dispatchEvent(new Event("appinstalled"));
    expect(appScreen.canInstall).toBe(false);
  });

  it("shows the keys on a computer, and neither on a touch screen nor on a narrow one", () => {
    for (const [on, keys] of [
      [[], true],
      [["pointer: coarse"], false],
      [["max-width: 767px"], false],
    ] as const) {
      media([...on]);
      unwatch = watchScreen();
      expect(appScreen.keys).toBe(keys);
      unwatch();
    }
  });

  it("follows the page in and out of full screen", () => {
    media(["pointer: coarse"]);
    unwatch = watchScreen();
    setFullscreen(document.documentElement);
    document.dispatchEvent(new Event("fullscreenchange"));
    expect(appScreen.fullscreen).toBe(true);
    setFullscreen(null);
    document.dispatchEvent(new Event("fullscreenchange"));
    expect(appScreen.fullscreen).toBe(false);
  });

  it("remembers an earlier 'not now'", () => {
    media(["pointer: coarse"]);
    localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
    unwatch = watchScreen();
    window.dispatchEvent(new Event("beforeinstallprompt"));
    expect(appScreen.canInstall).toBe(false);
  });
});

describe("isIos", () => {
  it("knows iPhones and iPads, which say they are Macs, from a Mac", () => {
    const nav = (userAgent: string, platform: string, maxTouchPoints: number) => ({
      userAgent,
      platform,
      maxTouchPoints,
    });
    expect(isIos(nav("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", "iPhone", 5))).toBe(
      true,
    );
    expect(isIos(nav("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5))).toBe(true);
    expect(isIos(nav("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 0))).toBe(
      false,
    );
    expect(isIos(nav("Mozilla/5.0 (Linux; Android 15; Pixel 9)", "Linux armv8l", 5))).toBe(false);
  });
});

describe("toggleFullscreen", () => {
  it("leaves the page as it was when the browser refuses", async () => {
    document.documentElement.requestFullscreen = vi.fn(() => Promise.reject(new Error("no")));
    await toggleFullscreen();
    expect(appScreen.fullscreen).toBe(false);
  });

  it("leaves full screen when the page is in it", async () => {
    setFullscreen(document.documentElement);
    document.exitFullscreen = vi.fn(() => {
      setFullscreen(null);
      return Promise.resolve();
    });
    await toggleFullscreen();
    expect(document.exitFullscreen).toHaveBeenCalled();
    expect(appScreen.fullscreen).toBe(false);
  });
});

describe("ScreenButton", () => {
  it("is not there on a computer", () => {
    render(ScreenButton);
    expect(screen.queryByTestId("fullscreen")).toBeNull();
  });

  it("goes full screen on a tap, then offers to leave it", async () => {
    Object.assign(appScreen, { touch: true, supported: true });
    document.documentElement.requestFullscreen = vi.fn(() => {
      setFullscreen(document.documentElement);
      return Promise.resolve();
    });
    render(ScreenButton);
    await fireEvent.click(screen.getByRole("button", { name: "Pantalla completa" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("button", { name: "Salir de pantalla completa" })).toBeTruthy(),
    );
  });
});

describe("InstallCard", () => {
  it("opens Chrome's prompt once, then goes", async () => {
    const prompt = vi.fn(() => Promise.resolve());
    Object.assign(appScreen, {
      touch: true,
      prompt: {
        prompt,
        userChoice: Promise.resolve({ outcome: "accepted" }),
      } as unknown as InstallPromptEvent,
    });
    render(InstallCard);
    await fireEvent.click(screen.getByRole("button", { name: "Instalar" }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByTestId("install-card")).toBeNull();
  });

  it("tells an iPhone the steps, and stays away after 'not now'", async () => {
    Object.assign(appScreen, { touch: true, ios: true });
    render(InstallCard);
    expect(screen.getByText(/Agregar a inicio/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Instalar" })).toBeNull();
    await fireEvent.click(screen.getByRole("button", { name: "Ahora no" }));
    expect(screen.queryByTestId("install-card")).toBeNull();
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe("1");
  });
});
