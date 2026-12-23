/** How a generala table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelChoice } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS } from "./types";

export const GENERALA = cardGame<Schemas["GeneralaRoomOptions"]>({
  id: "generala",
  name: "Generala",
  path: "/api/generala",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 2,
  },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "doble",
      values: [false, true],
      start: true,
      label: "generala.doble",
      hint: () => t("generala.dobleHint"),
      fact: (on) => (on ? null : t("generala.noDoble")),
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
  sharesDevice: true,
});

export default GENERALA;
