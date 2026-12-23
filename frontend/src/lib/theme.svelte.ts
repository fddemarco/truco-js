/**
 * Day and night. "auto" follows the device's own dark mode, as it changes; "day" and "night"
 * are the player's choice, kept in localStorage. Night is `data-theme="night"` on <html>
 * (src/night.css); app.html sets it before the first paint with these same rules, so a page
 * opened at night never flashes white.
 */
export const THEMES = ["auto", "day", "night"] as const;
export type ThemeChoice = (typeof THEMES)[number];

export const THEME_KEY = "theme";
const isChoice = (v: unknown): v is ThemeChoice => THEMES.includes(v as ThemeChoice);

/** The device's dark mode, where the browser says it. */
const query = (): MediaQueryList | null =>
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

function stored(): ThemeChoice {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return isChoice(value) ? value : "auto";
  } catch {
    return "auto";
  }
}

const state = $state({ choice: stored(), deviceDark: query()?.matches ?? false });

export const theme = {
  get choice(): ThemeChoice {
    return state.choice;
  },
  get night(): boolean {
    return state.choice === "auto" ? state.deviceDark : state.choice === "night";
  },
};

/** Puts the theme on the page. */
function paint(): void {
  const root = document.documentElement;
  if (theme.night) root.dataset.theme = "night";
  else delete root.dataset.theme;
}

export function setTheme(choice: ThemeChoice): void {
  state.choice = choice;
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // No storage (private mode): the choice lasts for the session.
  }
  paint();
}

/** The quick button: the other one of the two, from what is on screen now. */
export const toggleTheme = (): void => setTheme(theme.night ? "day" : "night");

/** Follows the device while the choice is "auto", and other tabs. Returns how to stop. */
export function watchTheme(): () => void {
  const media = query();
  const device = () => {
    state.deviceDark = media?.matches ?? false;
    paint();
  };
  const tab = (e: StorageEvent) => {
    if (e.key !== THEME_KEY) return;
    state.choice = stored();
    paint();
  };
  device();
  media?.addEventListener("change", device);
  window.addEventListener("storage", tab);
  return () => {
    media?.removeEventListener("change", device);
    window.removeEventListener("storage", tab);
  };
}
