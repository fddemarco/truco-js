import { redirect } from "@sveltejs/kit";
import { flags } from "$lib/flags";

export const load = () => {
  if (!flags.story) redirect(307, "/truco");
};
