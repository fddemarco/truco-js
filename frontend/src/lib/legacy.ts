/**
 * Links from before the games hub: truco's pages lived at the root (`/play`, `/learn`,
 * `/rules`) and now live under `/truco`. Shared links and bookmarks still open them. The
 * table (`/play/<id>`) did not move: it serves every game.
 */
const MOVED = ["/play", "/learn", "/rules"] as const;

/** Where an old path now lives, or null if it did not move. */
export function movedPath(pathname: string, search = ""): string | null {
  for (const root of MOVED) {
    const rest = pathname.slice(root.length);
    if (
      pathname.startsWith(root) &&
      (rest === "" || rest === "/" || (root !== "/play" && rest.startsWith("/")))
    ) {
      return `/truco${root}${rest === "/" ? "" : rest}${search}`;
    }
  }
  return null;
}
