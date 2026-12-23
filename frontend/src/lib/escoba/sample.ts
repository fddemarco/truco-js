/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { format: "mano_a_mano", target: 30, party: null },
  places: 2,
  bot: "pimc",
} satisfies SetupSample;
