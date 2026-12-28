import { redirect } from "@sveltejs/kit";
import { localIsOpen } from "$lib/story/opens";

export const load = () => {
  if (!localIsOpen()) redirect(307, "/truco/story");
};
