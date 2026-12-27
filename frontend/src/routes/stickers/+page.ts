import { redirect } from "@sveltejs/kit";
import { flags } from "$lib/flags";
import { loadPacks } from "$lib/stickers/packs";

export const load = async ({ fetch }) => {
  if (!flags.stickers) redirect(307, "/");
  return { packs: await loadPacks(fetch) };
};
