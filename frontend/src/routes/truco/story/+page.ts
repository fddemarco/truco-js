import { redirect } from "@sveltejs/kit";
import { currentTier, story } from "$lib/story/story.svelte";

/** Once it has started, the story opens on the map of the league it goes on in. */
export const load = () => {
  if (story().hero) redirect(307, `/truco/story/${currentTier()}`);
};
