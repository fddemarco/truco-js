import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

/** Old links: how to play was a page of the settings, and before that each was a `?tab=`. */
export const load: PageLoad = ({ params, url }) => {
  const old = url.searchParams.get("tab");
  if ((params.tab ?? old) === "howto") redirect(307, "/truco/rules");
  if (old) redirect(307, `/settings/${encodeURIComponent(old)}`);
};
