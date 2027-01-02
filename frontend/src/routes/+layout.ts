import { redirect } from "@sveltejs/kit";
import { ENTRIES, GAMES } from "$lib/games";
import { movedPath } from "$lib/legacy";
import type { LayoutLoad } from "./$types";

// SPA: render in the browser only; adapter-static serves index.html for every route.
export const ssr = false;
export const prerender = false;

/** A link that moved goes where its page is now, and one to a game this build doesn't offer (/dev,
 * or a deprecated one) to the hub. */
export const load: LayoutLoad = ({ url }) => {
  const moved = movedPath(url.pathname, url.search);
  if (moved) redirect(308, moved);
  const id = url.pathname.split("/")[1];
  const open = GAMES.some((game) => game.id === id && game.href);
  if (!open && ENTRIES.some((game) => game.id === id)) redirect(307, "/");
};
