import { redirect } from "@sveltejs/kit";
import { flags } from "$lib/flags";

export const load = () => {
  if (!flags.achievements) redirect(307, "/truco");
};
