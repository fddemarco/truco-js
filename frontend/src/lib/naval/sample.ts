/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { tiros: "repite", fleet: "clasica", touching: false },
  places: 2,
  bot: null,
} satisfies SetupSample;
