/** How a chancho va table is set up ($lib/setup). It is a race for the table, so everyone
 * plays on their own device. */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelChoice } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS } from "./types";

export const CHANCHO = cardGame<Schemas["ChanchoRoomOptions"]>({
  id: "chancho",
  name: "chancho va",
  path: "/api/chancho",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 4,
  },
  places: ({ players }) => players ?? 4,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 4 }),
  options: [
    {
      key: "eliminacion",
      values: [false, true],
      start: false,
      label: "chancho.eliminacion",
      hint: () => t("chancho.eliminacionHint"),
      fact: (on) => t(on ? "chancho.eliminacion" : "chancho.firstOut"),
    },
    HINTS,
  ],
  party: null,
  bots: (label) =>
    (
      [
        ["high", "dificil"],
        ["medium", "normal"],
        ["low", "facil"],
      ] as const
    ).map(([tier, level]) => ({
      tier,
      bots: [{ value: levelChoice(level), name: label(level), browser: false }],
    })),
  sharesDevice: false,
});
