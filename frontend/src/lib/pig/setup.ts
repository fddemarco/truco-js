/** How a pig table is set up ($lib/setup). It is a race for the table, so everyone
 * plays on their own device. */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelGroups } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS } from "./types";

export const PIG = cardGame<Schemas["PigRoomOptions"]>({
  id: "pig",
  path: "/api/pig",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 4,
  },
  places: ({ players }) => players ?? 4,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 4 }),
  options: [
    {
      key: "elimination",
      values: [false, true],
      start: false,
      label: "pig.elimination",
      hint: () => t("pig.eliminationHint"),
      fact: (on) => t(on ? "pig.elimination" : "pig.firstOut"),
    },
    HINTS,
  ],
  bots: levelGroups,
  sharesDevice: false,
});

export default PIG;
