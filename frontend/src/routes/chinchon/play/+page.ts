import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

// An old link to the page that set a table up.
export const load: PageLoad = () => {
  redirect(308, "/chinchon/local");
};
