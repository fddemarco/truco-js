import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

/** Old links: how to play and the profile were pages of the settings, and before that each was a `?tab=`. */
export const load: PageLoad = ({ params, url }) => {
  const old = url.searchParams.get("tab");
  if ((params.tab ?? old) === "howto") redirect(307, "/truco/rules");
  if ((params.tab ?? old) === "profile") redirect(307, "/profile");
  if (old) redirect(307, `/settings/${encodeURIComponent(old)}`);
};
