/**
 * The page the player opened the settings from, and its game if it is one's: the settings page
 * offers what that game has, and its way back leads there. The layout notes each page; it is
 * kept for the tab's session, so reloading the settings changes nothing.
 */
const KEY = "settings:from";

interface Origin {
  path: string;
  /** Null from the hub, or when the settings were opened straight. */
  game: string | null;
}

function load(): Origin {
  try {
    const { path, game } = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    // A page of this app, never an address elsewhere.
    if (typeof path === "string" && /^\/(?!\/)/.test(path))
      return { path, game: typeof game === "string" ? game : null };
  } catch {
    // no storage, or not ours: as if opened straight
  }
  return { path: "/", game: null };
}

export const origin = $state<Origin>(load());

export function cameFrom(path: string, game: string | null): void {
  if (path.startsWith("/settings")) return;
  Object.assign(origin, { path, game });
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ path, game }));
  } catch {
    // not kept: a reload goes back to the hub
  }
}
