/** How a new table of this game starts, for the test of every game's setup (LocalSetup.test.ts). */
import type { SetupSample } from "$lib/setup/samples";

export default {
  options: { firing: "hit_again", fleet: "classic", touching: false },
  places: 2,
  bot: null,
} satisfies SetupSample;
