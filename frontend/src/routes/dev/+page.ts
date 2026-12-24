import { redirect } from "@sveltejs/kit";
import { DEVELOPER } from "$lib/flags";

/** Only a developer build has it: in the app from Google Play there is nothing here. */
export const load = () => {
  if (!DEVELOPER) redirect(307, "/");
};
