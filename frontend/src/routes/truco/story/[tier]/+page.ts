import { redirect } from "@sveltejs/kit";
import { isOpen, story } from "$lib/story/story.svelte";
import { TIER_IDS } from "$lib/story/tiers";

export const load = ({ params }) => {
  const tier = TIER_IDS.find((id) => id === params.tier);
  if (!tier || !story().hero || !isOpen(tier)) redirect(307, "/truco/story");
  return { tier };
};
