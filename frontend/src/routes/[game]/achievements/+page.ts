import { redirect } from "@sveltejs/kit";
import { ACHIEVEMENTS } from "$lib/achievements/award";
import { flags } from "$lib/flags";

/** Any game's that has them: a file `lib/<game>/achievements.ts`. */
export const load = ({ params: { game } }) => {
  if (!flags.achievements || !ACHIEVEMENTS[game]) redirect(307, `/${game}`);
  return { game };
};
