/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { format: "heads_up", target: 100 },
  places: 2,
  bot: null,
} satisfies SetupSample;
