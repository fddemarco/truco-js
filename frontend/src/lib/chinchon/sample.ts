/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { deck: 50, limit: 100, menos_diez: true, reenganche: false, party: null },
  places: 2,
  bot: "heur-tuned-1",
} satisfies SetupSample;
