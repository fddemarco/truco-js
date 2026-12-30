/**
 * Full screen on phones, and installing the app.
 *
 * Mobile browsers have no full-screen command of their own, so on a touch screen the app
 * offers one at the tables, and only there (`ScreenButton`, the table menus): the Fullscreen API, which Android allows and
 * iPhones don't (there the button never shows). Desktop browsers have their own (F11), so
 * the app asks for nothing there.
 *
 * Installed from the browser (Add to Home screen; static/manifest.webmanifest), the app opens
 * full screen from its own icon on Android and iPhone alike, and offers no button.
 * `InstallCard` offers that install: Chrome's own prompt where the browser has one
 * (`beforeinstallprompt`), the steps on an iPhone or iPad, which has none.
 */
import { IN_APP } from "$lib/flags";

/** A touch screen: the only devices where the app offers full screen or installing. */
export const TOUCH_QUERY = "(pointer: coarse)";
/** Where the app never writes a key: touch screens, and windows as narrow as a phone (some phones
 * with a pen say that their pointer is a fine one). */
export const KEYLESS_QUERY = "(pointer: coarse), (max-width: 767px)";
/** Opened from the home-screen icon (the manifest's display). Never the browser's own tab. */
const INSTALLED_QUERY = "(display-mode: standalone), (display-mode: fullscreen)";
/** Where an earlier "not now" on the install card is kept. */
export const INSTALL_DISMISSED_KEY = "truco.installDismissed";

/** Chrome's install prompt (not in TypeScript's DOM types). */
export interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** An iPhone, iPod or iPad (iPadOS says it is a Mac, but a Mac has no touch screen). */
export function isIos(nav: Pick<Navigator, "userAgent" | "platform" | "maxTouchPoints">): boolean {
  return (
    /iPhone|iPad|iPod/.test(nav.userAgent) ||
    (nav.platform === "MacIntel" && nav.maxTouchPoints > 1)
  );
}

class Screen {
  /** The page is full screen (the Fullscreen API). */
  fullscreen = $state(false);
  /** The browser allows the page to go full screen. */
  supported = $state(false);
  /** A touch screen. */
  touch = $state(false);
  /** The keys are shown: a computer. They work either way, for a phone with a keyboard. */
  keys = $state(true);
  /** Running as the installed app. Decided at start: installing opens a new window. */
  installed = $state(false);
  /** An iPhone or iPad: installed from the share menu, never from a prompt. */
  ios = $state(false);
  /** Chrome's install prompt, kept until it is used. */
  prompt = $state<InstallPromptEvent | null>(null);
  /** The player said "not now" to the install card. */
  dismissed = $state(false);

  /** The full-screen button shows: a touch screen whose browser allows it, not installed. */
  get canFullscreen(): boolean {
    return this.touch && this.supported && !this.installed;
  }

  /** The install card shows: a touch screen, not installed, the browser can install it. */
  get canInstall(): boolean {
    return this.touch && !this.installed && !this.dismissed && (!!this.prompt || this.ios);
  }
}

export const appScreen = new Screen();

/** Reads the device and follows it. Called once, by the layout; returns its cleanup. */
export function watchScreen(): () => void {
  const touch = window.matchMedia(TOUCH_QUERY);
  const keyless = window.matchMedia(KEYLESS_QUERY);
  appScreen.touch = touch.matches;
  appScreen.keys = !keyless.matches;
  appScreen.supported = !!document.fullscreenEnabled;
  appScreen.fullscreen = !!document.fullscreenElement;
  appScreen.installed =
    IN_APP ||
    window.matchMedia(INSTALLED_QUERY).matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  appScreen.ios = isIos(navigator);
  try {
    appScreen.dismissed = localStorage.getItem(INSTALL_DISMISSED_KEY) === "1";
  } catch {
    appScreen.dismissed = false;
  }

  const onTouch = (e: MediaQueryListEvent) => (appScreen.touch = e.matches);
  const onKeyless = (e: MediaQueryListEvent) => (appScreen.keys = !e.matches);
  const onChange = () => (appScreen.fullscreen = !!document.fullscreenElement);
  const onPrompt = (e: Event) => {
    // Keep Chrome's prompt for the install card instead of its own mini bar.
    e.preventDefault();
    appScreen.prompt = e as InstallPromptEvent;
  };
  const onInstalled = () => (appScreen.prompt = null);
  touch.addEventListener("change", onTouch);
  keyless.addEventListener("change", onKeyless);
  document.addEventListener("fullscreenchange", onChange);
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  return () => {
    touch.removeEventListener("change", onTouch);
    keyless.removeEventListener("change", onKeyless);
    document.removeEventListener("fullscreenchange", onChange);
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
  };
}

/** Goes full screen, or leaves it. Must run from a tap: browsers allow nothing else. */
export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen({ navigationUI: "hide" });
  } catch {
    // Refused (no tap, or the browser said no): the page stays as it was.
  }
  appScreen.fullscreen = !!document.fullscreenElement;
}

/** Chrome's install prompt; the card goes once it has been used, whatever the answer. */
export async function install(): Promise<void> {
  const prompt = appScreen.prompt;
  if (!prompt) return;
  appScreen.prompt = null;
  await prompt.prompt().catch(() => {});
}

/** "Not now": the install card stays away on this device. */
export function dismissInstall(): void {
  appScreen.dismissed = true;
  try {
    localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
  } catch {
    // Private mode: it stays away until the page reloads.
  }
}
