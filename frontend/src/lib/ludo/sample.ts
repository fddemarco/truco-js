/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { fichas: 4, barreras: true, premio: true },
  places: 2,
  bot: null,
} satisfies SetupSample;
