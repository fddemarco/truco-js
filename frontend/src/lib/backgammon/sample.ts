/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { target: 3, with_cube: false },
  places: 2,
  bot: null,
} satisfies SetupSample;
