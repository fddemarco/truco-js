/**
 * Links that moved, still opened from shared links and bookmarks. Before the games hub truco's
 * pages lived at the root (`/play`, `/learn`, `/rules`); its one setup page (`/truco/play`)
 * became a room for online games, opened from truco's home, and `/truco/local`. The table
 * (`/play/<id>`) did not move: it serves every game.
 *
 * Later the code's language became English, and with it what names a game, a level or a chapter in
 * a link (`/damas/learn/la-dama`): renamed.ts knows today's names.
 */
import { renamed } from "./renamed";

const MOVED = ["/learn", "/rules"] as const;
const SETUP = ["/play", "/truco/play"];

/** Where an old path now lives, or null if it did not move. */
export function movedPath(pathname: string, search = ""): string | null {
  if (SETUP.includes(pathname.replace(/\/$/, "")))
    return new URLSearchParams(search).get("where") === "local" ? "/truco/local" : "/truco";
  for (const root of MOVED) {
    const rest = pathname.slice(root.length);
    if (pathname.startsWith(root) && (rest === "" || rest.startsWith("/")))
      return `/truco${root}${rest === "/" ? "" : rest.split("/").map(renamed).join("/")}${search}`;
  }
  const [, game = "", ...rest] = pathname.split("/");
  if (game === "play") return null;
  const now = ["", game, ...rest].map(renamed).join("/");
  return now === pathname ? null : now + search;
}
