import { redirect } from "@sveltejs/kit";
import { flags } from "$lib/flags";

export const load = () => {
  if (!flags.shop) redirect(307, "/");
};
