/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { format: "parejas", target: 5000 },
  places: 4,
  bot: null,
} satisfies SetupSample;
