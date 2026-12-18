import { redirect } from "@sveltejs/kit";
import { movedPath } from "$lib/legacy";
import type { PageLoad } from "./$types";

// An old link to one of truco's pages, from before they moved under /truco.
export const load: PageLoad = ({ url }) => {
  redirect(308, movedPath(url.pathname, url.search) ?? "/truco");
};
