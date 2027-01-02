/** How a ludo table is set up ($lib/setup). */
import type { Schemas } from "$lib/api/client";
import { t } from "$lib/i18n.svelte";
import { cardGame, HINTS } from "$lib/setup/cards";
import { levelChoice } from "$lib/table/roster";
import { MAX_PLAYERS, MIN_PLAYERS } from "./types";

export const LUDO = cardGame<Schemas["LudoRoomOptions"]>({
  id: "ludo",
  path: "/api/ludo",
  size: {
    key: "players",
    values: Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => MIN_PLAYERS + i),
    start: 2,
  },
  places: ({ players }) => players ?? 2,
  title: ({ players }) => t("setup.playersCount", { n: players ?? 2 }),
  options: [
    {
      key: "pieces",
      values: [4, 2],
      start: 4,
      label: "ludo.pieces",
      hint: () => t("ludo.piecesHint"),
      name: (n) => t("ludo.piecesCount", { n: Number(n) }),
      fact: (n) => (n === 4 ? null : t("ludo.piecesCount", { n: Number(n) })),
    },
    {
      key: "blockades",
      values: [false, true],
      start: true,
      label: "ludo.blockades",
      hint: () => t("ludo.blockadesHint"),
      fact: (on) => (on ? null : t("ludo.noBlockades")),
    },
    {
      key: "bonus",
      values: [false, true],
      start: true,
      label: "ludo.bonus",
      hint: () => t("ludo.bonusHint"),
      fact: (on) => (on ? null : t("ludo.noBonus")),
    },
    HINTS,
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

export default LUDO;
