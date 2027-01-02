/** How a generala table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame } from "$lib/setup/cards";
import { levelChoice } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS } from "./types";

export const GENERALA = cardGame<Schemas["GeneralaRoomOptions"]>({
  id: "generala",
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
      key: "double",
      values: [false, true],
      start: true,
      label: "generala.double",
      hint: () => t("generala.dobleHint"),
      fact: (on) => (on ? null : t("generala.noDoble")),
    },
  ],
  bots: (label) =>
    (
      [
        ["high", "hard"],
        ["medium", "normal"],
        ["low", "easy"],
      ] as const
    ).map(([tier, level]) => ({
      tier,
      bots: [{ value: levelChoice(level), name: label(level), browser: false }],
    })),
  sharesDevice: true,
});

export default GENERALA;
