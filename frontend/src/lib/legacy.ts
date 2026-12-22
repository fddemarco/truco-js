/**
 * Links that moved, still opened from shared links and bookmarks. Before the games hub truco's
 * pages lived at the root (`/play`, `/learn`, `/rules`); its one setup page (`/truco/play`)
 * became a room for online games, opened from truco's home, and `/truco/local`. The table
 * (`/play/<id>`) did not move: it serves every game.
 */
const MOVED = ["/learn", "/rules"] as const;
const SETUP = ["/play", "/truco/play"];

/** Where an old path now lives, or null if it did not move. */
export function movedPath(pathname: string, search = ""): string | null {
  if (SETUP.includes(pathname.replace(/\/$/, "")))
    return new URLSearchParams(search).get("where") === "local" ? "/truco/local" : "/truco";
  for (const root of MOVED) {
    const rest = pathname.slice(root.length);
    if (pathname.startsWith(root) && (rest === "" || rest.startsWith("/")))
      return `/truco${root}${rest === "/" ? "" : rest}${search}`;
  }
  return null;
}
